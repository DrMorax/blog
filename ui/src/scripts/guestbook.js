import DOMPurify from "dompurify";

const dateFormatter = new Intl.DateTimeFormat("en", {
  year: "numeric",
  month: "short",
  day: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

function parseMessageDate(raw) {
  if (!raw) return null;
  const trimmed = typeof raw === "string" ? raw.trim() : raw;
  const normalized =
    typeof trimmed === "string" &&
    /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(trimmed)
      ? `${trimmed.replace(" ", "T")}Z`
      : trimmed;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime()) || date.getUTCFullYear() <= 1) {
    return null;
  }
  return date;
}

export function initGuestbook(container) {
  const form = container.querySelector("#guestbook-form");
  if (!form) return;

  const status = form.querySelector("#form-status");
  form.onsubmit = async (event) => {
    event.preventDefault();
    try {
      const response = await fetch(form.action, {
        method: form.method,
        body: new FormData(form),
      });
      const result = await response.json();
      status.textContent = result.message;
      if (result.success) form.reset();
    } catch {
      status.textContent = "Server connection failed.";
    }
  };

  loadNotes(form.action, container.querySelector("#messages-list"));
}

const REPLY_DELIMITER_RE = /\s---(?:\s|$)/;

function splitMessageReply(raw) {
  if (typeof raw !== "string") {
    return { body: "", reply: "" };
  }
  const match = REPLY_DELIMITER_RE.exec(raw);
  if (!match) {
    return { body: raw, reply: "" };
  }
  const body = raw.slice(0, match.index).trimEnd();
  const reply = raw.slice(match.index + match[0].length).trim();
  if (!body || !reply) {
    return { body: raw, reply: "" };
  }
  return { body, reply };
}

function appendSanitizedHtml(container, raw) {
  container.append(
    DOMPurify.sanitize(raw, {
      USE_PROFILES: { html: true },
      RETURN_DOM_FRAGMENT: true,
    }),
  );
  container.querySelectorAll("a[href]").forEach((anchor) => {
    anchor.setAttribute("rel", "nofollow noopener noreferrer ugc");
  });
}

async function loadNotes(url, list) {
  try {
    const response = await fetch(url);
    const result = await response.json();
    if (!response.ok || !result.success || !Array.isArray(result.data)) {
      throw new Error("Guestbook unavailable");
    }

    if (!result.data.length) {
      list.textContent = "No notes yet. Be the first to sign!";
      return;
    }
    list.replaceChildren(
      ...result.data.map((note) => {
        const { body, reply } = splitMessageReply(note.message);

        const card = document.createElement("article");
        card.className = reply ? "message card has-reply" : "message card";

        const main = document.createElement("div");
        main.className = "message-main";

        const header = document.createElement("header");
        header.className = "message-header";

        const name = document.createElement("h3");
        name.textContent = note.name || "Anon";
        header.append(name);

        const createdAt = parseMessageDate(note.created_at);
        if (createdAt) {
          const time = document.createElement("time");
          time.className = "message-date";
          time.dateTime = createdAt.toISOString();
          time.title = dateTimeFormatter.format(createdAt);
          time.textContent = dateFormatter.format(createdAt);
          header.append(time);
        }

        const message = document.createElement("div");
        message.className = "message-body";
        appendSanitizedHtml(message, body);

        main.append(header, message);
        card.append(main);

        if (reply) {
          const replyEl = document.createElement("aside");
          replyEl.className = "message-reply";
          replyEl.setAttribute("aria-label", "Reply from Morax");

          const replyHeader = document.createElement("header");
          replyHeader.className = "message-reply-header";

          const replyAuthor = document.createElement("span");
          replyAuthor.className = "message-reply-author";
          replyAuthor.textContent = "Morax";

          replyHeader.append(replyAuthor);

          const replyBody = document.createElement("div");
          replyBody.className = "message-reply-body";
          appendSanitizedHtml(replyBody, reply);

          replyEl.append(replyHeader, replyBody);
          card.append(replyEl);
        }

        return card;
      }),
    );
  } catch {
    list.textContent = "The guestbook is offline. Check back soon.";
  }
}
