# Colabs - Code Editor

## Problem

Two people typing in the same file is easy to demo and hard to get right. If both edit the same line, or one loses connection for a minute, a simple "send the whole file" approach overwrites somebody's work.

It gets harder with more than one server: two people in the same room may be connected to different machines, and both still have to see the same text.

I built Colabs for the times when this matters most: coding interviews, teaching and pairing remotely. People open a link and start typing, with nothing to install.

## Approach

- **Merge edits instead of sending files.** The editor uses Yjs, a CRDT library. Each change is a small update that can arrive late or out of order, and every copy still ends up the same.
- **Make reconnecting ordinary.** On joining or reconnecting, the browser says what it already has. The server replies with only what's missing and asks for anything typed offline.
- **Pass updates on untouched.** One update can depend on another that a server hasn't received yet. So each server forwards updates exactly as they arrived, not as its own copy understood them.
- **Keep older clients working.** People on the previous version can share a room with people on the new one: the server translates between the two message formats.

## Architecture

```mermaid
flowchart TD
  accTitle: Colabs architecture
  accDescr: Two browsers each connect to a different server. The servers share rooms through Redis and save documents to Postgres.
  A["<b>Browser A</b><br/>CodeMirror + Yjs"] <--> S1
  B["<b>Browser B</b><br/>CodeMirror + Yjs"] <--> S2
  subgraph R["Rooms shared through Redis"]
    S1["<b>Server 1</b><br/>Socket.IO"]
    S2["<b>Server 2</b><br/>Socket.IO"]
  end
  R --> P[("<b>Postgres</b><br/>saved documents")]
```

- **Socket.IO** carries edits, cursors, chat and call signalling over one connection.
- **Redis** is optional. Without it, one server keeps rooms in memory. With it, several servers share rooms.
- **People join before the database is ready.** Rooms sync over sockets first and save afterwards, so a slow database start doesn't block anyone.
- **Code runs elsewhere.** Programs go to a separate runner backed by Judge0, which sandboxes each one.

## Results

- An automated test starts two servers on one Redis and has both sides type into the same document. It checks that no characters are lost or doubled, and that people who join late see the same text.
- That test runs on every push against a stand-in, a real Redis 7 and a single server.

**Known limit:** if two servers close the same meeting in the same minute, it can save an extra snapshot. A shared lock for background jobs would fix it.
