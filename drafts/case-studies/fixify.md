# FIXify

## Problem

When an order goes wrong between a client, a broker and an exchange, the evidence is a FIX log: thousands of lines of `tag=value` pairs, often with several sessions mixed together. The person debugging it has to answer three questions quickly:

- Which of these messages belong to the same order?
- Where did the time go?
- Can I share this log without leaking an account number or a password?

I work on electronic trading systems and FIX integrations, so these are questions from my own field.

## Approach

I built the tools around those questions, on a small shared set of FIX functions.

- **Following an order.** An order changes ID each time it is amended, so searching for one ID misses half the story. FIXify links messages that share a `ClOrdID`, `OrigClOrdID`, `OrderID` or `ExecID` using union-find, so an order and its amendments and fills end up in one chain. Links the data can't show can be added by hand.
- **Measuring latency.** Timestamps are read to the microsecond and reported as p50, p95 and p99, because an average hides the slow orders people complain about.
- **Sharing safely.** The sanitizer masks credentials, accounts, prices or sizes, then recalculates `BodyLength` and `CheckSum`, so the cleaned log is still valid FIX. Values can instead be replaced with keyed hashes (HMAC-SHA256): the same account always gets the same alias, so the log can still be traced.

## Architecture

```mermaid
flowchart TD
  accTitle: FIXify architecture
  accDescr: A log file or pasted text goes through shared FIX functions, then order correlation, latency analysis and the log sanitizer, with results shown in the browser.
  A["<b>Log file or paste</b>"] --> B["<b>Shared FIX code</b><br/>delimiters, times,<br/>checksums"]
  B --> T
  subgraph T["Tools, in the browser"]
    C["<b>Order correlation</b><br/>union-find over IDs"]
    D["<b>Latency analysis</b><br/>in a Web Worker"]
    E["<b>Log sanitizer</b><br/>2,000 lines a chunk"]
    C ~~~ D ~~~ E
  end
  T --> F["<b>Results</b>"]
```

- **Next.js and React**, with the log tools running in the browser.
- **Long jobs don't freeze the page.** Latency parsing runs in a Web Worker. The sanitizer pauses between chunks so the page can redraw and show progress.
- **Not everything is local.** FixDrop, the file-sharing tool, can relay data through the server, held in memory with size limits and a 30-minute expiry. The AI interpreter answers from built-in rules or from Google Gemini.

## Results

- 100 automated tests, run with linting and a production build on every push.
- The tests cover awkward cases, such as tag `110=` being mistaken for the checksum tag `10=`, and logs of about 10 MB.

**What I'd do next:** the latency worker carries its own copy of some parsing code. I'd move it onto the shared functions so a fix in one place reaches both.
