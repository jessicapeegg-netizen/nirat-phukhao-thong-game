// ระบบห้องเล่นออนไลน์แบบ Peer-to-Peer (WebRTC ผ่าน PeerJS) รองรับ GitHub Pages โดยไม่ต้องมีเซิร์ฟเวอร์
// สถาปัตยกรรม Host-Authoritative: เจ้าของห้องเป็นศูนย์กลางคำนวณเกมและส่งสถานะซิงก์ให้ทุกคนแบบเรียลไทม์
window.BoardOnline = (() => {
  const ROOM_PREFIX = "nirat-pht-room-";
  const ICE_CONFIG = {
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" },
    ],
  };

  let peer = null;
  let role = "local"; // "local" | "host" | "guest"
  let roomCode = "";
  let myPeerId = "";
  let hostConn = null;
  let guestConns = {}; // peerId -> DataConnection
  let lobbyPlayers = []; // [{ peerId, name, isHost }]
  let callbacks = {};

  function genRoomCode() {
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  function destroy() {
    try {
      if (hostConn) hostConn.close();
      Object.values(guestConns).forEach((c) => {
        try {
          c.close();
        } catch (_) {}
      });
      if (peer) peer.destroy();
    } catch (_) {}
    peer = null;
    hostConn = null;
    guestConns = {};
    lobbyPlayers = [];
    role = "local";
    roomCode = "";
    myPeerId = "";
  }

  function broadcast(msg) {
    if (role !== "host") return;
    Object.values(guestConns).forEach((conn) => {
      if (conn && conn.open) {
        try {
          conn.send(msg);
        } catch (_) {}
      }
    });
  }

  function sendToHost(msg) {
    if (role !== "guest" || !hostConn || !hostConn.open) return false;
    try {
      hostConn.send(msg);
      return true;
    } catch (_) {
      return false;
    }
  }

  function createRoom(hostName, cbs = {}) {
    destroy();
    callbacks = cbs;
    if (typeof window.Peer === "undefined") {
      if (cbs.onError) cbs.onError("ไม่สามารถโหลดไลบรารีออนไลน์ (PeerJS) ได้ กรุณาตรวจการเชื่อมต่ออินเทอร์เน็ต");
      return;
    }

    role = "host";
    roomCode = genRoomCode();
    const peerId = ROOM_PREFIX + roomCode;

    peer = new window.Peer(peerId, { config: ICE_CONFIG });

    peer.on("open", (id) => {
      myPeerId = id;
      lobbyPlayers = [{ peerId: id, name: hostName || "เจ้าของห้อง", isHost: true }];
      if (cbs.onRoomCreated) cbs.onRoomCreated(roomCode, lobbyPlayers);
    });

    peer.on("connection", (conn) => {
      conn.on("data", (msg) => {
        if (!msg || typeof msg !== "object") return;
        if (msg.type === "JOIN") {
          if (lobbyPlayers.length >= 5) {
            conn.send({ type: "JOIN_REJECT", reason: "ห้องเต็มแล้ว (สูงสุด 5 คน)" });
            setTimeout(() => conn.close(), 300);
            return;
          }
          const guestName = String(msg.name || "ผู้เล่น").trim().slice(0, 24) || "ผู้เล่น";
          guestConns[conn.peer] = conn;
          if (!lobbyPlayers.some((p) => p.peerId === conn.peer)) {
            lobbyPlayers.push({ peerId: conn.peer, name: guestName, isHost: false });
          }
          const playerIdx = lobbyPlayers.findIndex((p) => p.peerId === conn.peer);
          conn.send({ type: "JOIN_OK", roomCode, playerIdx, lobbyPlayers });
          broadcast({ type: "LOBBY_UPDATE", lobbyPlayers });
          if (callbacks.onLobbyUpdate) callbacks.onLobbyUpdate(lobbyPlayers);
          return;
        }
        if (msg.type === "ACTION" && callbacks.onGuestAction) {
          const pIdx = lobbyPlayers.findIndex((p) => p.peerId === conn.peer);
          if (pIdx >= 0) callbacks.onGuestAction(pIdx, msg.action);
        }
      });

      const handleDisconnect = () => {
        const idx = lobbyPlayers.findIndex((p) => p.peerId === conn.peer);
        const leftName = idx >= 0 ? lobbyPlayers[idx].name : "ผู้เล่น";
        delete guestConns[conn.peer];
        if (callbacks.onPeerLeave) callbacks.onPeerLeave(conn.peer, leftName, idx);
      };
      conn.on("close", handleDisconnect);
      conn.on("error", handleDisconnect);
    });

    peer.on("error", (err) => {
      const msg =
        err && err.type === "unavailable-id"
          ? "รหัสห้องนี้ถูกใช้งานอยู่ กำลังสุ่มใหม่..."
          : `เชื่อมต่อห้องออนไลน์ไม่สำเร็จ (${err.type || err.message || "error"})`;
      if (err && err.type === "unavailable-id") {
        setTimeout(() => createRoom(hostName, cbs), 400);
        return;
      }
      if (callbacks.onError) callbacks.onError(msg);
    });
  }

  function joinRoom(code, guestName, cbs = {}) {
    destroy();
    callbacks = cbs;
    if (typeof window.Peer === "undefined") {
      if (cbs.onError) cbs.onError("ไม่สามารถโหลดไลบรารีออนไลน์ (PeerJS) ได้ กรุณาตรวจการเชื่อมต่ออินเทอร์เน็ต");
      return;
    }

    const cleanCode = String(code || "").replace(/\D/g, "").slice(0, 6);
    if (cleanCode.length < 4) {
      if (cbs.onError) cbs.onError("กรุณากรอกรหัสห้อง 4 หลักให้ถูกต้อง");
      return;
    }

    role = "guest";
    roomCode = cleanCode;
    const targetHostId = ROOM_PREFIX + cleanCode;

    peer = new window.Peer({ config: ICE_CONFIG });

    peer.on("open", (id) => {
      myPeerId = id;
      hostConn = peer.connect(targetHostId, { reliable: true });

      hostConn.on("open", () => {
        hostConn.send({ type: "JOIN", name: guestName || "ผู้เล่น" });
      });

      hostConn.on("data", (msg) => {
        if (!msg || typeof msg !== "object") return;
        if (msg.type === "JOIN_REJECT") {
          if (callbacks.onError) callbacks.onError(msg.reason || "ไม่สามารถเข้าห้องได้");
          destroy();
          return;
        }
        if (msg.type === "JOIN_OK") {
          lobbyPlayers = msg.lobbyPlayers || [];
          if (callbacks.onJoined) callbacks.onJoined(msg.roomCode, msg.playerIdx, lobbyPlayers);
          return;
        }
        if (msg.type === "LOBBY_UPDATE") {
          lobbyPlayers = msg.lobbyPlayers || [];
          if (callbacks.onLobbyUpdate) callbacks.onLobbyUpdate(lobbyPlayers);
          return;
        }
        if (msg.type === "STATE_SYNC" && callbacks.onStateSync) {
          callbacks.onStateSync(msg.state);
        }
      });

      hostConn.on("close", () => {
        if (callbacks.onHostDisconnected) callbacks.onHostDisconnected();
      });

      hostConn.on("error", () => {
        if (callbacks.onError) callbacks.onError("การเชื่อมต่อกับเจ้าของห้องขัดข้อง");
      });
    });

    peer.on("error", (err) => {
      const msg =
        err && err.type === "peer-unavailable"
          ? `ไม่พบห้องรหัส "${cleanCode}" กรุณาตรวจสอบรหัสห้องกับเจ้าของห้อง`
          : `เชื่อมต่อไม่สำเร็จ (${err.type || err.message || "network"})`;
      if (callbacks.onError) callbacks.onError(msg);
    });
  }

  return {
    createRoom,
    joinRoom,
    broadcast,
    sendToHost,
    destroy,
    getRole: () => role,
    getRoomCode: () => roomCode,
    getLobbyPlayers: () => lobbyPlayers,
    setCallbacks: (cbs) => {
      callbacks = { ...callbacks, ...cbs };
    },
  };
})();
