# ABC Learning Adventure

Leo Interactive's free alphabet learning project.

This branch contains the two-level alphabet learning test build. See [testing and startup
instructions](abc/README.md) and [development status](abc/DEVELOPMENT_STATUS.md).

Start from the repository root:

```bash
python3 -m http.server 8081 --bind 127.0.0.1
```

Open http://127.0.0.1:8081/abc/ in your browser. No online account or application
dependencies are needed.

Not released; flashcards and letter-picture matching are available, with offline English pronunciation and three selectable natural voices available in both levels. No runtime speech model is required. Spanish, French, and German visual learning packs are selectable; their neural recordings await owner generation and listening QA.
