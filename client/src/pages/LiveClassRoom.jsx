import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import { getSocket } from "../services/socket";

const ICE_SERVERS = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };

const LiveClassRoom = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [liveClass, setLiveClass] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [remoteStreams, setRemoteStreams] = useState({}); // { socketId: MediaStream }
  const [chatMessages, setChatMessages] = useState([]);
  const [chatInput, setChatInput] = useState("");
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);

  const localVideoRef = useRef(null);
  const localStreamRef = useRef(null);
  const peersRef = useRef({}); // { socketId: RTCPeerConnection }
  const socketRef = useRef(null);

  useEffect(() => {
    let cancelled = false;

    const setup = async () => {
      try {
        const res = await api.get(`/live-classes/${id}`);
        if (cancelled) return;
        setLiveClass(res.data.liveClass);

        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (cancelled) return;
        localStreamRef.current = stream;
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;

        const socket = getSocket();
        socketRef.current = socket;
        socket.connect();

        socket.emit("join-room", { roomId: res.data.liveClass.roomId, name: user.name });

        socket.on("peer-joined", ({ socketId, name }) => {
          createPeerConnection(socketId, true, res.data.liveClass.roomId);
        });

        socket.on("signal", async ({ from, data }) => {
          let pc = peersRef.current[from];
          if (!pc) pc = createPeerConnection(from, false, res.data.liveClass.roomId);

          if (data.type === "offer") {
            await pc.setRemoteDescription(new RTCSessionDescription(data));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            socket.emit("signal", { roomId: res.data.liveClass.roomId, to: from, data: pc.localDescription });
          } else if (data.type === "answer") {
            await pc.setRemoteDescription(new RTCSessionDescription(data));
          } else if (data.candidate) {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(data));
            } catch (e) {
              console.warn("ICE candidate error", e);
            }
          }
        });

        socket.on("peer-left", ({ socketId }) => {
          if (peersRef.current[socketId]) {
            peersRef.current[socketId].close();
            delete peersRef.current[socketId];
          }
          setRemoteStreams((prev) => {
            const copy = { ...prev };
            delete copy[socketId];
            return copy;
          });
        });

        socket.on("chat-message", (msg) => {
          setChatMessages((prev) => [...prev, msg]);
        });
      } catch (err) {
        setErrorMsg(err.response?.data?.message || err.message || "Failed to join the class");
      }
    };

    const createPeerConnection = (socketId, isInitiator, roomId) => {
      const pc = new RTCPeerConnection(ICE_SERVERS);
      peersRef.current[socketId] = pc;

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => pc.addTrack(track, localStreamRef.current));
      }

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socketRef.current.emit("signal", { roomId, to: socketId, data: event.candidate });
        }
      };

      pc.ontrack = (event) => {
        setRemoteStreams((prev) => ({ ...prev, [socketId]: event.streams[0] }));
      };

      if (isInitiator) {
        pc.onnegotiationneeded = async () => {
          const offer = await pc.createOffer();
          await pc.setLocalDescription(offer);
          socketRef.current.emit("signal", { roomId, to: socketId, data: pc.localDescription });
        };
      }

      return pc;
    };

    setup();

    return () => {
      cancelled = true;
      if (socketRef.current) {
        socketRef.current.emit("leave-room", { roomId: liveClass?.roomId });
        socketRef.current.off("peer-joined");
        socketRef.current.off("signal");
        socketRef.current.off("peer-left");
        socketRef.current.off("chat-message");
        socketRef.current.disconnect();
      }
      Object.values(peersRef.current).forEach((pc) => pc.close());
      peersRef.current = {};
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const toggleMic = () => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setMicOn(track.enabled);
    }
  };

  const toggleCam = () => {
    const track = localStreamRef.current?.getVideoTracks()[0];
    if (track) {
      track.enabled = !track.enabled;
      setCamOn(track.enabled);
    }
  };

  const sendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim() || !liveClass) return;
    socketRef.current.emit("chat-message", { roomId: liveClass.roomId, message: chatInput, name: user.name });
    setChatInput("");
  };

  const leaveRoom = () => navigate(-1);

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col">
      <header className="p-4 flex justify-between items-center bg-gray-800">
        <h1 className="font-semibold">{liveClass?.title || "Live Class"}</h1>
        <button onClick={leaveRoom} className="text-sm bg-red-600 px-3 py-1.5 rounded-lg">Leave</button>
      </header>

      {errorMsg && <p className="text-red-400 text-sm p-4">{errorMsg}</p>}

      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 content-start overflow-y-auto">
          <div className="relative bg-black rounded-xl overflow-hidden aspect-video">
            <video ref={localVideoRef} autoPlay muted playsInline className="w-full h-full object-cover" />
            <span className="absolute bottom-1 left-2 text-xs bg-black/50 px-2 py-0.5 rounded">You</span>
          </div>
          {Object.entries(remoteStreams).map(([socketId, stream]) => (
            <RemoteVideo key={socketId} stream={stream} />
          ))}
        </div>

        <div className="w-72 bg-gray-800 flex flex-col">
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {chatMessages.map((m, i) => (
              <div key={i} className="text-sm">
                <span className="font-medium text-primary">{m.name}: </span>
                <span>{m.message}</span>
              </div>
            ))}
          </div>
          <form onSubmit={sendChat} className="p-2 flex gap-2 border-t border-gray-700">
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Type a message..."
              className="flex-1 bg-gray-700 rounded-lg px-3 py-1.5 text-sm outline-none"
            />
            <button type="submit" className="text-xs bg-primary px-3 py-1.5 rounded-lg">Send</button>
          </form>
        </div>
      </div>

      <div className="p-4 flex justify-center gap-3 bg-gray-800">
        <button onClick={toggleMic} className={`px-4 py-2 rounded-lg text-sm ${micOn ? "bg-gray-700" : "bg-red-600"}`}>
          {micOn ? "Mute" : "Unmute"}
        </button>
        <button onClick={toggleCam} className={`px-4 py-2 rounded-lg text-sm ${camOn ? "bg-gray-700" : "bg-red-600"}`}>
          {camOn ? "Camera Off" : "Camera On"}
        </button>
      </div>
    </div>
  );
};

const RemoteVideo = ({ stream }) => {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);
  return (
    <div className="relative bg-black rounded-xl overflow-hidden aspect-video">
      <video ref={ref} autoPlay playsInline className="w-full h-full object-cover" />
    </div>
  );
};

export default LiveClassRoom;
