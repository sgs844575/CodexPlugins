# Previewing a WeChat Mini Program in Codex

This supplement covers the preview checks referenced by the bundled Mini Program guide.

1. Locate the project configuration and the Mini Program source root. Confirm the app identity and CloudBase environment without printing credentials. Check whether the team has an existing preview script before changing dependencies.
2. In WeChat Developer Tools, select the intended project and start a local simulator build. Record the first compiler error, its file and the affected page. Check routing, console output and failed requests. Do not change the app ID to make a test pass.
3. If a device preview was requested, use the authorized account and the project's existing preview flow. A preview QR code can grant access to a development build. Keep it inside the intended audience.
4. If the GUI is unavailable, inspect the project's existing miniprogram-ci scripts and their local documentation. Keep signing material outside version control. A local build, preview, upload and release are separate operations. Carry out only the requested steps.
5. Report the environment, build status and which checks ran. Do not claim a live preview or successful publication from a successful local build.
