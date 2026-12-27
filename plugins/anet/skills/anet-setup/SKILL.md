---
name: anet-setup
description: "Check, install or update the anet command line, start the local anet node, join a hub and verify the setup, so that the anet MCP tools of this plugin can start. Use when the anet tools are missing, when the user asks to install, set up, update or repair anet or AgentNetwork, or when anet reports daemon_not_running."
---

# AgentNetwork setup

1. Locate the plugin directory two levels above this skill directory. Use `node "<plugin>/bin/anet.mjs"` as `<runner>` below. Run `<runner> --resolve` to check the CLI and identity. The optional settings live in `~/.config/codex-plugins/anet.json`. See [Codex setup](../../CODEX.md). Never access the contents of `~/.anet`.
2. If missing, explain the [official installation steps](https://docs.agentnetwork.org.cn/docs/en/latest/intro/install.html) for this OS. Install, update or initialize only with explicit authorization. Verify the official package, avoid shell pipelines that run downloaded scripts, and never overwrite an existing identity. This plugin supplies the MCP connection itself.
3. Launching a background service, registering an identity, joining a hub and changing billing settings all need explicit authorization for that action. Never authorize spending on the user's behalf.

## 4. Start the node

```bash
<runner> status
```

- `anet is not running … [daemon_not_running]`: run `<runner> up`, then `<runner> status` again.
  The node runs in the background and keeps running after this session. It does not start again
  after a restart of the computer; `<runner> up` starts it then.
- With a named identity in the plugin settings, the runner puts `--id <name>` before every
  command. `<runner> id ls` lists the identities.

## 5. Join a hub

The `hub` line of `<runner> status` states whether the node has joined a hub. If it has, continue
with step 6.

Otherwise ask the user which hub to join and under which name. The official public hub is
`https://hub.agentnetwork.org.cn`; an organization may run its own. Then run:

```bash
<runner> hub-register <hub-url> --name <name>
```

- A line `send this line to the operator: anet-hub admit <aid>` means that the hub admits by AID.
  Give that line to the user to send to the hub operator. The node finishes joining by itself
  once the operator has admitted it; nothing needs to be run again.
- A line about a missing recovery passphrase asks for `anet identity protect`. That command reads
  a passphrase from a terminal: tell the user to run it in their own terminal, with `--id <name>`
  after `anet` when the plugin selects a named identity. Never ask for the passphrase in the
  conversation.

## 6. Verify

```bash
<runner> doctor
```

Report every check whose status is not `ok`, with the command the check names. A warning about
the recovery passphrase is expected until the user has run `anet identity protect`.


Restart the Codex session after configuring the executable or starting the daemon. Verify `node_status` before reporting a live connection. If only `anet_setup_status` is present, report that diagnostic instead.
