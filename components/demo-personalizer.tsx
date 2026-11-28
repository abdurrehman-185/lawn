"use client";

import { useEffect } from "react";

/**
 * Demo personalisation: /?biz=Ponti+Landscapes&city=Cary shows the visitor's own business
 * name and city everywhere on the site. Only plain text is changed (never HTML), and the
 * values are remembered while the visitor clicks around the site.
 */
const DEFAULT_NAME = "GreenLine Lawn Care";
const DEFAULT_CITY = "Springfield";

function clean(value: string | null): string {
  return (value || "").replace(/[<>{}\u0000-\u001f]/g, "").trim().slice(0, 60);
}

function remember(key: string, value: string): string {
  try {
    if (value) sessionStorage.setItem(key, value);
    else value = sessionStorage.getItem(key) || "";
  } catch {
    /* storage blocked: use the link only */
  }
  return value;
}

export function DemoPersonalizer() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    // Tells Jarvis (anonymously, by code only) that this preview was opened.
    const r = (params.get("r") || "").replace(/[^a-z0-9]/gi, "").slice(0, 16);
    if (r) {
      try {
        if (!sessionStorage.getItem("jv-" + r)) {
          sessionStorage.setItem("jv-" + r, "1");
          fetch("https://ntfy.sh/jv-ddfba56824717e12", { method: "POST", body: "open " + r + " " + location.pathname, keepalive: true }).catch(() => {});
        }
      } catch {
        /* storage blocked */
      }
    }
    const biz = remember("demo-biz", clean(params.get("biz")));
    const city = remember("demo-city", clean(params.get("city")));
    if (!biz && !city) return;

    const swap = (text: string) => {
      let out = text;
      if (biz) out = out.split(DEFAULT_NAME).join(biz);
      if (city) out = out.split(DEFAULT_CITY).join(city);
      return out;
    };
    const apply = (root: Node) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const nodes: Text[] = [];
      while (walker.nextNode()) nodes.push(walker.currentNode as Text);
      for (const node of nodes) {
        const next = swap(node.data);
        if (next !== node.data) node.data = next;
      }
    };
    const fixTitle = () => {
      const next = swap(document.title);
      if (next !== document.title) document.title = next;
    };
    apply(document.body);
    fixTitle();
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        m.addedNodes.forEach((n) => apply(n));
        if (m.type === "characterData" && m.target.nodeType === Node.TEXT_NODE) {
          const t = m.target as Text;
          const next = swap(t.data);
          if (next !== t.data) t.data = next;
        }
      }
      fixTitle();
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, []);
  return null;
}
