"use client";

import { useEffect, useRef, useState } from "react";
import { Badge, Btn, Modal } from "./ui";
import { Icon } from "./icons";
import type { Endpoint } from "@/lib/types";
import { getEndpointDeep } from "@/lib/deep";
import { getState } from "@/lib/store";
import { addMinutes, formatDateTime, simDayStart } from "@/lib/format";

type Line = { kind: "cmd" | "out" | "meta" | "err"; text: string };

export function RemoteShell({
  open,
  onClose,
  endpoint,
}: {
  open: boolean;
  onClose: () => void;
  endpoint: Endpoint;
}) {
  const [lines, setLines] = useState<Line[]>([]);
  const [value, setValue] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const scroller = useRef<HTMLDivElement | null>(null);
  const input = useRef<HTMLInputElement | null>(null);
  const deep = getEndpointDeep(endpoint);

  useEffect(() => {
    if (!open) return;
    const clock = getState().clock;
    const sessionTime = addMinutes(simDayStart(clock.day), clock.minute);
    setLines([
      { kind: "meta", text: `AEGIS REMOTE SHELL · session ${endpoint.agentId.slice(-8).toUpperCase()}` },
      { kind: "meta", text: `Target ${endpoint.hostname} · ${endpoint.os} ${endpoint.osVersion} · ${endpoint.ip}` },
      { kind: "meta", text: `Authenticated as response-tier · ${formatDateTime(sessionTime)}` },
      { kind: "out", text: "Type `help` for commands. This is a simulated response session; every command is audited." },
    ]);
    setValue("");
    setHistory([]);
    setHistoryIndex(-1);
  }, [open, endpoint]);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => input.current?.focus(), 80);
    return () => clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [lines]);

  function append(next: Line[]) {
    setLines((current) => [...current, ...next]);
  }

  function outputFor(command: string): Line[] {
    const c = command.toLowerCase().trim();
    if (c === "help") {
      return [
        { kind: "out", text: "whoami           current response identity" },
        { kind: "out", text: "hostname         endpoint name" },
        { kind: "out", text: "ipconfig         network interfaces" },
        { kind: "out", text: "systeminfo       OS and agent details" },
        { kind: "out", text: "ps               running processes" },
        { kind: "out", text: "netstat          active connections" },
        { kind: "out", text: "ls [path]        list a directory" },
        { kind: "out", text: "cat <path>       print a file preview" },
        { kind: "out", text: "history          command history" },
        { kind: "out", text: "clear            clear terminal" },
        { kind: "out", text: "exit             close the session" },
      ];
    }
    if (c === "whoami") return [{ kind: "out", text: `AEGIS\\response-${endpoint.id.toLowerCase()}` }];
    if (c === "hostname") return [{ kind: "out", text: endpoint.hostname }];
    if (c === "pwd") return [{ kind: "out", text: endpoint.platform === "windows" ? `C:\\Users\\${endpoint.userName.split(" ")[0].toLowerCase()}` : `/home/${endpoint.userName.split(" ")[0].toLowerCase()}` }];
    if (c === "ipconfig" || c === "ifconfig") {
      return [
        { kind: "out", text: `Ethernet adapter Ethernet0:` },
        { kind: "out", text: `   IPv4 Address. . . . . . . . . . . : ${endpoint.ip}` },
        { kind: "out", text: `   Subnet Mask . . . . . . . . . . . : 255.255.255.0` },
        { kind: "out", text: `   Default Gateway . . . . . . . . . : ${endpoint.ip.split(".").slice(0, 3).join(".")}.1` },
      ];
    }
    if (c === "systeminfo") {
      return [
        { kind: "out", text: `Host Name:                 ${endpoint.hostname}` },
        { kind: "out", text: `OS Name:                  ${endpoint.os} ${endpoint.osVersion}` },
        { kind: "out", text: `Registered Owner:         ${endpoint.userName}` },
        { kind: "out", text: `Aegis Agent:              ${endpoint.agentVersion} (${endpoint.agentId})` },
        { kind: "out", text: `Last Seen:                ${formatDateTime(endpoint.lastSeen)}` },
        { kind: "out", text: `Isolation:                ${endpoint.status}` },
      ];
    }
    if (c === "ps" || c === "tasklist" || c === "get-process") {
      return [
        { kind: "meta", text: `${"PID".padEnd(7)}${"USER".padEnd(20)}PROCESS` },
        ...deep.processes.slice(0, 14).map((process) => ({
          kind: "out" as const,
          text: `${String(process.pid).padEnd(7)}${process.user.padEnd(20)}${process.name}`,
        })),
      ];
    }
    if (c === "netstat") {
      if (deep.network.length === 0) return [{ kind: "out", text: "No active connections." }];
      return [
        { kind: "meta", text: `${"PROTO".padEnd(8)}${"LOCAL".padEnd(26)}${"REMOTE".padEnd(26)}STATE` },
        ...deep.network.slice(0, 12).map((connection) => ({
          kind: "out" as const,
          text: `${connection.protocol.padEnd(8)}${`${endpoint.ip}:${connection.srcPort}`.padEnd(26)}${`${connection.dstIp}:${connection.dstPort}`.padEnd(26)}ESTABLISHED`,
        })),
      ];
    }
    if (c.startsWith("ls") || c.startsWith("dir")) {
      const files = deep.files.slice(0, 10).map((file) => file.path.split(/[\\/]/).at(-1) ?? file.path);
      return [
        { kind: "out", text: `Directory: ${endpoint.platform === "windows" ? "C:\\" : "/"}` },
        ...Array.from(new Set(files)).map((file) => ({ kind: "out" as const, text: `  ${file}` })),
      ];
    }
    if (c.startsWith("cat ") || c.startsWith("type ")) {
      const path = command.slice(command.indexOf(" ") + 1);
      const file = deep.files.find((entry) => entry.path.toLowerCase().includes(path.toLowerCase()));
      if (!file) return [{ kind: "err", text: `File not found: ${path}` }];
      return [
        { kind: "out", text: file.path },
        { kind: "out", text: `Size: ${file.size ?? "unknown"} bytes · signer: ${file.signer ?? "unsigned"}` },
        { kind: "out", text: `Verdict: ${file.verdict}${file.hash ? ` · SHA-256 ${file.hash}` : ""}` },
      ];
    }
    if (c === "history") {
      return history.length === 0 ? [{ kind: "out", text: "No commands yet." }] : history.map((item, index) => ({ kind: "out" as const, text: `${String(index + 1).padStart(2, "0")}  ${item}` }));
    }
    return [{ kind: "err", text: `Unrecognized command: ${command}. Type "help" for available commands.` }];
  }

  function submit() {
    const command = value.trim();
    if (!command) return;
    if (command.toLowerCase() === "exit") {
      onClose();
      return;
    }
    if (command.toLowerCase() === "clear") {
      setLines([{ kind: "meta", text: "Terminal cleared. Session remains audited." }]);
      setValue("");
      return;
    }
    append([{ kind: "cmd", text: `aegis@${endpoint.id}:~$ ${command}` }, ...outputFor(command)]);
    setHistory((current) => [...current, command]);
    setHistoryIndex(-1);
    setValue("");
  }

  function handleHistory(direction: "up" | "down") {
    if (history.length === 0) return;
    const nextIndex = direction === "up"
      ? Math.min(history.length - 1, historyIndex < 0 ? history.length - 1 : historyIndex - 1)
      : Math.max(-1, historyIndex + 1);
    setHistoryIndex(nextIndex);
    setValue(nextIndex >= 0 ? history[nextIndex] : "");
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Remote shell · ${endpoint.hostname}`}
      size="xl"
      footer={<><Badge tone="accent" icon="lock">Audited session</Badge><span className="mono tiny faint">{endpoint.agentId}</span><span style={{ flex: 1 }} /><Btn variant="ghost" icon="close" onClick={onClose}>End session</Btn></>}
    >
      <div className="remote-shell" data-guide="remote-shell">
        <div className="remote-shell-bar">
          <span className="row" style={{ gap: 7 }}><span className="status-dot online" /><span className="mono tiny">LIVE RESPONSE</span></span>
          <span className="mono tiny faint">{endpoint.hostname} · {endpoint.userName} · {endpoint.os}</span>
          <Badge tone={endpoint.status === "isolated" ? "warn" : "ok"}>{endpoint.status}</Badge>
        </div>
        <div className="remote-terminal" ref={scroller} onClick={() => input.current?.focus()}>
          <div className="remote-banner">
            <Icon name="terminal" size={18} />
            <div>
              <strong>AEGIS RTR</strong>
              <span className="mono tiny faint"> remote response channel · simulation</span>
            </div>
          </div>
          {lines.map((line, index) => (
            <div key={index} className={`remote-line ${line.kind}`}>{line.text}</div>
          ))}
          <div className="remote-prompt">
            <span className="remote-prompt-label">aegis@{endpoint.id}:~$</span>
            <input
              ref={input}
              value={value}
              onChange={(event) => setValue(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") submit();
                if (event.key === "ArrowUp") { event.preventDefault(); handleHistory("up"); }
                if (event.key === "ArrowDown") { event.preventDefault(); handleHistory("down"); }
              }}
              aria-label="Remote shell command"
              autoComplete="off"
              spellCheck={false}
            />
          </div>
        </div>
        <div className="remote-hints">
          <span className="mono tiny faint">TRY</span>
          {["ps", "netstat", "whoami", "systeminfo"].map((command) => (
            <button key={command} className="chip" onClick={() => setValue(command)}>{command}</button>
          ))}
          <span className="tiny faint" style={{ marginLeft: "auto" }}>↵ run · ↑↓ history</span>
        </div>
      </div>
    </Modal>
  );
}
