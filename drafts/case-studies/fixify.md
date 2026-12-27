# FIXify

## Problem

When an order goes wrong between a client, a broker and an exchange, the evidence is a FIX log: thousands of lines of `tag=value` pairs, often with several sessions mixed together. The person debugging it has to answer three questions quickly:

- Which of these messages belong to the same order?
- Where did the time go?
- Can I share this log without leaking an account number or a password?

**[YOU: one or two sentences on what you saw at work that made you build this. Leave out client names.]**

## Approach

I built the tools around those questions, on a small shared set of FIX functions.

- **Following an order.** An order changes ID each time it is amended, so searching for one ID misses half the story. FIXify links messages that share a `ClOrdID`, `OrigClOrdID`, `OrderID` or `ExecID` using union-find, so an order and its amendments and fills end up in one chain. Links the data can't show can be added by hand.
- **Measuring latency.** Timestamps are read to the microsecond and reported as p50, p95 and p99, because an average hides the slow orders people complain about.
- **Sharing safely.** The sanitizer masks credentials, accounts, prices or sizes, then recalculates `BodyLength` and `CheckSum`, so the cleaned log is still valid FIX. Values can instead be replaced with keyed hashes (HMAC-SHA256): the same account always gets the same alias, so the log can still be traced.

## Architecture

```
 log file or paste
        |
        v
  shared FIX functions  (delimiters, timestamps, BodyLength, CheckSum)
        |
        +--> order correlation   union-find over order IDs
        +--> latency analysis    Web Worker, falls back to the main thread
        +--> log sanitizer       chunks of 2,000 lines
        |
        v
  results in the browser
```

- **Next.js and React**, with the log tools running in the browser.
- **Long jobs don't freeze the page.** Latency parsing runs in a Web Worker. The sanitizer pauses between chunks so the page can redraw and show progress.
- **Not everything is local.** FixDrop, the file-sharing tool, can relay data through the server, held in memory with size limits and a 30-minute expiry. The AI interpreter answers from built-in rules or from Google Gemini.

## Results

- 100 automated tests, run with linting and a production build on every push.
- The tests cover awkward cases, such as tag `110=` being mistaken for the checksum tag `10=`, and logs of about 10 MB.
- **[YOU: who uses it, or a real before and after, such as how long tracing an order took by hand.]**

**What I'd do next:** the latency worker carries its own copy of some parsing code. I'd move it onto the shared functions so a fix in one place reaches both. **[YOU: agree, or replace with your own.]**
