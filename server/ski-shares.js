/*
MIT License

Copyright (c) 2027 jmfrohs & lBader44

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

const crypto = require("crypto");

module.exports = function registerSkiShares(
  router,
  { store, requireUser, checkRateLimit },
) {
  const clients = new Map();

  function notifyUsers(userIds) {
    for (const userId of new Set(userIds.filter(Boolean))) {
      const listeners = clients.get(userId);
      if (!listeners) continue;
      for (const res of listeners) {
        res.write("event: shares-changed\ndata: {}\n\n");
      }
    }
  }

  function recipientIdsForSki(owner, skiId) {
    return (owner.skiShares || [])
      .filter((share) => share.skiId === skiId && share.status === "accepted")
      .map((share) => share.recipientId);
  }

  function getSki(owner, skiId) {
    if (!owner.dataSync?.preferences?.skis) return null;
    return owner.dataSync.data.skis.find((ski) => String(ski.id) === skiId);
  }

  function findShare(id) {
    for (const owner of store.users) {
      const share = (owner.skiShares || []).find((item) => item.id === id);
      if (share) return { owner, share };
    }
    return null;
  }

  function isRecipient(share, user) {
    return share.status === "accepted"
      ? share.recipientId === user.id
      : share.recipientEmail === store.normalizeEmail(user.email);
  }

  function visibleShare(owner, share, viewer) {
    const ski = getSki(owner, share.skiId);
    if (
      !ski ||
      (share.status === "accepted" && !store.findById(share.recipientId))
    )
      return null;
    const hideDetails = share.status === "pending" && viewer.id !== owner.id;
    return {
      id: share.id,
      skiId: hideDetails ? null : share.skiId,
      skiName: hideDetails ? "" : ski.name || ski.model || "",
      ownerEmail: hideDetails ? "" : owner.email,
      recipientEmail: share.recipientEmail,
      permission: share.permission,
      includeLogbook: Boolean(
        share.includeLogbook && owner.dataSync.preferences.logbook,
      ),
      status: share.status,
    };
  }

  function revision(value) {
    return crypto
      .createHash("sha256")
      .update(JSON.stringify(value))
      .digest("base64url");
  }

  function nextUpdatedAt(value) {
    return new Date(
      Math.max(Date.now(), (Date.parse(value.updatedAt) || 0) + 1),
    ).toISOString();
  }

  function fitsSyncLimit(
    sync,
    category,
    items,
    deleted = sync.deleted[category],
  ) {
    return (
      Buffer.byteLength(JSON.stringify({ items, deleted })) <= 4 * 1024 * 1024
    );
  }

  function protect(owner, category, id) {
    const current = owner.sharedSyncProtected || {};
    return {
      skis: [
        ...new Set([
          ...(current.skis || []),
          ...(category === "skis" ? [id] : []),
        ]),
      ],
      logbook: [
        ...new Set([
          ...(current.logbook || []),
          ...(category === "logbook" ? [id] : []),
        ]),
      ],
    };
  }

  function access(req, res, { accepted = false, edit = false } = {}) {
    const found = findShare(req.params.id);
    if (
      !found ||
      !getSki(found.owner, found.share.skiId) ||
      (found.owner.id !== req.authUser.id &&
        !isRecipient(found.share, req.authUser))
    ) {
      res.status(404).json({ error: "Freigabe nicht gefunden." });
      return null;
    }
    if (
      (accepted && found.share.status !== "accepted") ||
      (edit &&
        (found.share.recipientId !== req.authUser.id ||
          found.share.permission !== "edit"))
    ) {
      res.status(403).json({ error: "Keine Berechtigung für diese Aktion." });
      return null;
    }
    return found;
  }

  router.get("/shares", requireUser, (req, res) => {
    const incoming = [];
    const outgoing = [];
    for (const owner of store.users) {
      for (const share of owner.skiShares || []) {
        if (owner.id !== req.authUser.id && !isRecipient(share, req.authUser))
          continue;
        const result = visibleShare(owner, share, req.authUser);
        if (!result) continue;
        (owner.id === req.authUser.id ? outgoing : incoming).push(result);
      }
    }
    res.set("Cache-Control", "no-store").json({ incoming, outgoing });
  });

  router.post("/shares", requireUser, checkRateLimit, (req, res) => {
    const { skiId, emails, permission, includeLogbook } = req.body || {};
    if (
      typeof skiId !== "string" ||
      !getSki(req.authUser, skiId) ||
      !Array.isArray(emails) ||
      emails.length < 1 ||
      emails.length > 50 ||
      !["view", "edit"].includes(permission) ||
      typeof includeLogbook !== "boolean"
    ) {
      return res
        .status(400)
        .json({
          error: "Ungültige Freigabedaten oder Ski nicht synchronisiert.",
        });
    }
    const recipients = emails.map((email) =>
      typeof email === "string" ? store.normalizeEmail(email) : "",
    );
    if (
      recipients.some(
        (email) =>
          email.length > 254 ||
          !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
          email === store.normalizeEmail(req.authUser.email),
      ) ||
      new Set(recipients).size !== recipients.length
    ) {
      return res
        .status(400)
        .json({
          error:
            "Bitte unterschiedliche gültige E-Mail-Adressen anderer Personen angeben.",
        });
    }
    const shares = [...(req.authUser.skiShares || [])];
    if (
      recipients.some((email) =>
        shares.some(
          (share) => share.skiId === skiId && share.recipientEmail === email,
        ),
      )
    ) {
      return res
        .status(409)
        .json({
          error: "Für mindestens ein Konto besteht bereits eine Freigabe.",
        });
    }
    for (const email of recipients) {
      shares.push({
        id: crypto.randomUUID(),
        skiId,
        recipientEmail: email,
        recipientId: null,
        permission,
        includeLogbook,
        status: "pending",
      });
    }
    store.update(req.authUser.id, { skiShares: shares });
    notifyUsers([
      req.authUser.id,
      ...recipients.map((email) => store.findByEmail(email)?.id),
    ]);
    res.status(201).json({ created: recipients.length });
  });

  router.post("/shares/:id/accept", requireUser, checkRateLimit, (req, res) => {
    const found = access(req, res);
    if (!found) return;
    if (
      !isRecipient(found.share, req.authUser) ||
      found.share.status !== "pending"
    ) {
      return res
        .status(403)
        .json({ error: "Einladung kann nicht angenommen werden." });
    }
    found.share.status = "accepted";
    found.share.recipientId = req.authUser.id;
    store.update(found.owner.id, { skiShares: found.owner.skiShares });
    notifyUsers([found.owner.id, req.authUser.id]);
    res.json({ share: visibleShare(found.owner, found.share, req.authUser) });
  });

  router.delete("/shares/:id", requireUser, (req, res) => {
    const found = access(req, res);
    if (!found) return;
    store.update(found.owner.id, {
      skiShares: found.owner.skiShares.filter(
        (share) => share.id !== found.share.id,
      ),
    });
    notifyUsers([
      found.owner.id,
      found.share.recipientId,
      store.findByEmail(found.share.recipientEmail)?.id,
    ]);
    res.status(204).end();
  });

  router.get("/shares/events", requireUser, (req, res) => {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });
    res.write(": connected\n\n");
    let listeners = clients.get(req.authUser.id);
    if (!listeners) {
      listeners = new Set();
      clients.set(req.authUser.id, listeners);
    }
    listeners.add(res);
    const heartbeat = setInterval(() => {
      res.write(": ping\n\n");
    }, 25_000);
    heartbeat.unref?.();
    req.on("close", () => {
      clearInterval(heartbeat);
      listeners.delete(res);
      if (listeners.size === 0) clients.delete(req.authUser.id);
    });
  });

  router.get("/shares/:id", requireUser, (req, res) => {
    const found = access(req, res, { accepted: true });
    if (!found) return;
    const ski = getSki(found.owner, found.share.skiId);
    const logbook =
      found.share.includeLogbook && found.owner.dataSync.preferences.logbook
        ? found.owner.dataSync.data.logbook.filter(
            (entry) => String(entry.skiId) === found.share.skiId,
          )
        : [];
    res.set("Cache-Control", "no-store").json({
      share: visibleShare(found.owner, found.share, req.authUser),
      ski,
      skiRevision: revision(ski),
      logbook: logbook.map((entry) => ({ entry, revision: revision(entry) })),
    });
  });

  router.put("/shares/:id/ski", requireUser, (req, res) => {
    const found = access(req, res, { accepted: true, edit: true });
    if (!found) return;
    const old = getSki(found.owner, found.share.skiId);
    const { ski, baseRevision } = req.body || {};
    if (
      !ski ||
      typeof ski !== "object" ||
      Array.isArray(ski) ||
      String(ski.id) !== found.share.skiId ||
      typeof baseRevision !== "string"
    ) {
      return res.status(400).json({ error: "Ungültige Skidaten." });
    }
    if (revision(old) !== baseRevision) {
      return res
        .status(409)
        .json({
          error: "Der Ski wurde zwischenzeitlich geändert. Bitte neu laden.",
        });
    }
    const updated = { ...ski, id: old.id, updatedAt: nextUpdatedAt(old) };
    const dataSync = found.owner.dataSync;
    const items = dataSync.data.skis.map((item) =>
      item === old ? updated : item,
    );
    if (!fitsSyncLimit(dataSync, "skis", items)) {
      return res
        .status(413)
        .json({ error: "Synchronisierungsdaten sind zu groß." });
    }
    dataSync.data.skis = items;
    store.update(found.owner.id, {
      dataSync,
      sharedSyncProtected: protect(found.owner, "skis", found.share.skiId),
    });
    notifyUsers([
      found.owner.id,
      ...recipientIdsForSki(found.owner, found.share.skiId),
    ]);
    res.json({ ski: updated, skiRevision: revision(updated) });
  });

  router.put("/shares/:id/logbook/:entryId", requireUser, (req, res) => {
    const found = access(req, res, { accepted: true, edit: true });
    if (!found) return;
    if (
      !found.share.includeLogbook ||
      !found.owner.dataSync.preferences.logbook
    ) {
      return res.status(403).json({ error: "Logbuch nicht freigegeben." });
    }
    const entries = found.owner.dataSync.data.logbook;
    const old = entries.find(
      (item) =>
        String(item.id) === req.params.entryId &&
        String(item.skiId) === found.share.skiId,
    );
    const { entry, baseRevision } = req.body || {};
    if (
      !entry ||
      typeof entry !== "object" ||
      Array.isArray(entry) ||
      req.params.entryId.length > 200 ||
      !["string", "number"].includes(typeof entry.id) ||
      !["string", "number"].includes(typeof entry.skiId) ||
      String(entry.id) !== req.params.entryId ||
      String(entry.skiId) !== found.share.skiId
    ) {
      return res.status(400).json({ error: "Ungültiger Logbucheintrag." });
    }
    if (
      (old && revision(old) !== baseRevision) ||
      (!old && baseRevision !== null) ||
      (!old &&
        found.owner.dataSync.deleted.logbook.some(
          (item) => item.id === req.params.entryId,
        )) ||
      (!old && entries.some((item) => String(item.id) === req.params.entryId))
    ) {
      return res
        .status(409)
        .json({
          error:
            "Der Logbucheintrag wurde zwischenzeitlich geändert. Bitte neu laden.",
        });
    }
    const updated = {
      ...entry,
      id: old ? old.id : req.params.entryId,
      skiId: found.share.skiId,
      updatedAt: nextUpdatedAt(old || {}),
    };
    const items = old
      ? entries.map((item) => (item === old ? updated : item))
      : [...entries, updated];
    if (
      items.length > 10000 ||
      !fitsSyncLimit(found.owner.dataSync, "logbook", items)
    ) {
      return res
        .status(413)
        .json({ error: "Synchronisierungsdaten sind zu groß." });
    }
    found.owner.dataSync.data.logbook = items;
    store.update(found.owner.id, {
      dataSync: found.owner.dataSync,
      sharedSyncProtected: protect(found.owner, "logbook", String(updated.id)),
    });
    notifyUsers([
      found.owner.id,
      ...recipientIdsForSki(found.owner, found.share.skiId),
    ]);
    res.json({ entry: updated, revision: revision(updated) });
  });

  router.delete("/shares/:id/logbook/:entryId", requireUser, (req, res) => {
    const found = access(req, res, { accepted: true, edit: true });
    if (!found) return;
    if (
      !found.share.includeLogbook ||
      !found.owner.dataSync.preferences.logbook
    ) {
      return res.status(403).json({ error: "Logbuch nicht freigegeben." });
    }
    const entries = found.owner.dataSync.data.logbook;
    const old = entries.find(
      (item) =>
        String(item.id) === req.params.entryId &&
        String(item.skiId) === found.share.skiId,
    );
    if (!old || revision(old) !== req.body?.baseRevision) {
      return res
        .status(409)
        .json({
          error:
            "Der Logbucheintrag wurde zwischenzeitlich geändert. Bitte neu laden.",
        });
    }
    const deletedAt = nextUpdatedAt(old);
    const sync = found.owner.dataSync;
    const items = entries.filter((item) => item !== old);
    const deleted = [
      ...sync.deleted.logbook.filter((item) => item.id !== String(old.id)),
      { id: String(old.id), skiId: found.share.skiId, deletedAt },
    ];
    if (
      deleted.length > 20000 ||
      !fitsSyncLimit(sync, "logbook", items, deleted)
    ) {
      return res
        .status(413)
        .json({ error: "Synchronisierungsdaten sind zu groß." });
    }
    sync.data.logbook = items;
    sync.deleted.logbook = deleted;
    store.update(found.owner.id, {
      dataSync: sync,
      sharedSyncProtected: protect(found.owner, "logbook", String(old.id)),
    });
    notifyUsers([
      found.owner.id,
      ...recipientIdsForSki(found.owner, found.share.skiId),
    ]);
    res.status(204).end();
  });

  return {
    notifySyncUpdate(previousOwner, nextOwner = previousOwner) {
      notifyUsers([
        ...(previousOwner?.skiShares || [])
          .filter((share) => share.status === "accepted")
          .map((share) => share.recipientId),
        ...(nextOwner?.skiShares || [])
          .filter((share) => share.status === "accepted")
          .map((share) => share.recipientId),
      ]);
    },
  };
};
