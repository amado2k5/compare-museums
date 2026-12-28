"""Project the published Compare library into a dedicated Neo4j database."""
import argparse
import hashlib
import json
import os
from collections import Counter, defaultdict
from pathlib import Path

OWNER = "compare.islam.museum"
BATCH = 250
LABELS = ("Question", "Answer", "Subject", "Source", "Comparison", "Scenario")
RELATIONS = ("HAS_ANSWER", "ABOUT", "CITES", "COMPARES", "FOR_QUESTION", "USES_SCENARIO")


def encode(value):
    return json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(",", ":"))


def graph(path):
    nodes = {}
    edges = defaultdict(list)

    def add(kind, key, **properties):
        identifier = kind + ":" + key
        row = {"id": identifier, "owner": OWNER, "kind": kind, **properties}
        if nodes.setdefault(identifier, row) != row:
            raise ValueError("Conflicting record: " + identifier)
        return identifier

    def link(start, relation, end, role=""):
        edges[start].append({"type": relation, "target": end, "role": role})

    def cite(start, evidence, role=""):
        url = evidence.get("sourceUrl") or evidence.get("url")
        if url:
            source = add("Source", hashlib.sha256(url.encode()).hexdigest(), url=url)
            link(start, "CITES", source, role)

    def subject(start, name, role=""):
        if name:
            link(start, "ABOUT", add("Subject", name, name=name), role)

    with path.open(encoding="utf-8") as stream:
        for line in stream:
            row = json.loads(line)
            if row.get("archived"):
                continue
            key = row["id"]
            common = {"url": row["url"], "topic": row["topic"], "payload": encode(row)}
            if "answers" in row:
                question = add("Question", key, title=row["question"], group=row["group"], **common)
                for name, evidence in row["answers"].items():
                    answer = add("Answer", key + ":" + name, text=evidence["text"],
                                 source=evidence["source"], locator=evidence["loc"],
                                 payload=encode(evidence))
                    link(question, "HAS_ANSWER", answer)
                    subject(answer, name)
                    cite(answer, evidence)
            elif "left" in row:
                case = add("Comparison", key, title=row["title"], **common)
                if not row["question"].startswith("history-"):
                    link(case, "FOR_QUESTION", "Question:" + row["question"])
                for side in ("left", "right"):
                    evidence = row[side]
                    subject(case, evidence["subject"], side)
                    cite(case, evidence, side)
                    if evidence.get("scenario"):
                        link(case, "USES_SCENARIO", "Scenario:" + evidence["scenario"], side)
                    else:
                        link(case, "COMPARES", "Answer:" + row["question"] + ":" + evidence["subject"], side)
            else:
                scenario = add("Scenario", key, title=row["title"], hypothetical=True, **common)
                subject(scenario, row.get("subject"))
                cite(scenario, row)
    counts = Counter(row["kind"] for row in nodes.values())
    if not all(counts[kind] for kind in LABELS):
        raise ValueError("Incomplete library")
    for key, row in nodes.items():
        outgoing = edges[key]
        if any(edge["target"] not in nodes for edge in outgoing):
            raise ValueError("Missing graph target for " + key)
        if len({encode(edge) for edge in outgoing}) != len(outgoing):
            raise ValueError("Duplicate edge for " + key)
        row["digest"] = hashlib.sha256(encode([row, outgoing]).encode()).hexdigest()
    return nodes, edges


def batches(rows):
    for start in range(0, len(rows), BATCH):
        yield rows[start:start + BATCH]


def write_nodes(tx, kind, rows):
    tx.run(f"""UNWIND $rows AS row
        MERGE (n:CompareRecord {{id: row.id}})
        SET n:Compare{kind}, n = row""", rows=rows).consume()


def write_edges(tx, ids, edges):
    tx.run("""UNWIND $ids AS id MATCH (n:CompareRecord {id:id})-[r]->()
        WHERE r.owner = $owner DELETE r""", ids=ids, owner=OWNER).consume()
    for relation in RELATIONS:
        rows = [{"id": key, **edge} for key in ids for edge in edges[key] if edge["type"] == relation]
        if rows:
            tx.run(f"""UNWIND $rows AS row
                MATCH (n:CompareRecord {{id:row.id}}), (m:CompareRecord {{id:row.target}})
                CREATE (n)-[:{relation} {{role:row.role, owner:$owner}}]->(m)""",
                   rows=rows, owner=OWNER).consume()
    tx.run("""UNWIND $ids AS id MATCH (n:CompareRecord {id:id})
        SET n.synced = true""", ids=ids).consume()


def sync(session, nodes, edges, dry_run):
    existing = {}
    for row in session.run("MATCH (n:CompareRecord) RETURN n.id AS id, n.owner AS owner, n.digest AS digest, n.synced AS synced"):
        if row["owner"] != OWNER or row["id"] in existing:
            raise ValueError("Unexpected ownership or duplicate ID in CompareRecord")
        existing[row["id"]] = row["digest"] if row["synced"] else None
    changed = [key for key, row in nodes.items() if existing.get(key) != row["digest"]]
    stale = sorted(existing.keys() - nodes.keys())
    print(f"Plan: {len(changed)} new or changed, {len(stale)} obsolete", flush=True)
    if dry_run:
        return
    if len(stale) > max(100, len(existing) // 10):
        raise ValueError("Unexpected reduction in graph size")
    session.run("""CREATE CONSTRAINT compare_record_id IF NOT EXISTS
        FOR (n:CompareRecord) REQUIRE n.id IS UNIQUE""").consume()
    for kind in LABELS:
        rows = [nodes[key] for key in changed if nodes[key]["kind"] == kind]
        for batch in batches(rows):
            session.execute_write(write_nodes, kind, batch)
    for batch in batches(changed):
        session.execute_write(write_edges, batch, edges)
    for batch in batches(stale):
        session.run("""UNWIND $ids AS id MATCH (n:CompareRecord {id:id,owner:$owner})-[r]-()
            WHERE r.owner = $owner DELETE r""", ids=batch, owner=OWNER).consume()
        session.run("""UNWIND $ids AS id MATCH (n:CompareRecord {id:id,owner:$owner}) DELETE n""",
                    ids=batch, owner=OWNER).consume()
    actual = session.run("""MATCH (n:CompareRecord {owner:$owner,synced:true})
        OPTIONAL MATCH (n)-[r {owner:$owner}]->()
        RETURN count(DISTINCT n) AS nodes, count(r) AS edges""", owner=OWNER).single()
    expected = (len(nodes), sum(map(len, edges.values())))
    if (actual["nodes"], actual["edges"]) != expected:
        raise ValueError("Graph counts differ from the published library")
    print(f"Verified {expected[0]} nodes and {expected[1]} relationships.")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--offline", action="store_true")
    parser.add_argument("--dry-run", action="store_true")
    options = parser.parse_args()
    nodes, edges = graph(Path("dist/graph.jsonl"))
    print(dict(Counter(row["kind"] for row in nodes.values())), flush=True)
    print("Relationships:", sum(map(len, edges.values())), flush=True)
    if options.offline:
        return
    from neo4j import GraphDatabase
    uri = os.environ["NEO4J_URI"]
    if not uri.startswith(("neo4j+s://", "bolt+s://")):
        raise ValueError("A TLS-verified Neo4j connection is required")
    with GraphDatabase.driver(uri, auth=(os.environ["NEO4J_USERNAME"], os.environ["NEO4J_PASSWORD"])) as driver:
        driver.verify_connectivity()
        with driver.session(database=os.environ["NEO4J_DATABASE"]) as session:
            sync(session, nodes, edges, options.dry_run)


if __name__ == "__main__":
    main()
