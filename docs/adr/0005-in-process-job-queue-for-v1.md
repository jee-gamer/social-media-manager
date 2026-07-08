# In-Process Job Queue For V1

The v1 app will use an in-process job queue for publishing, deletion, and retry work so long-running platform calls do not block browser requests. This fits a private/local app, with the accepted limitation that queued work depends on the local app process staying open.

