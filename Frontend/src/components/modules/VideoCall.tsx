import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./VideoCallPage.module.css";
import Peer from "peerjs";
import type { DataConnection, MediaConnection } from "peerjs";
import Header from "../elements/Header";
import AnimatedFooter from "../elements/AnimatedFooter";
import Support from "../elements/Support";
import cameraOn from "./cameraOn.png";
import cameraOff from "./cameraOff.png";
import next from "./next.png";
import iconImage from "./icon.png";
import microOn from "./microOn.png";
import microOff from "./microOff.png";
import user1Image from "./user1.png";
import user2Image from "./user2.png";
import { useNavigate } from "react-router-dom";

const backendUrl = import.meta.env.VITE_BACKEND_URL;

function VideoCallPage() {
  const [MuteMicrophone, setMuteMicrophone] = useState(false);
  const [CameraOff, setCameraOff] = useState(true);
  const [isUserActive, setIsUserActive] = useState(false);

  const [oppUsername, setTargetUsername] = useState("");

  const [targetPeerId, setTargetPeerId] = useState("");
  const [isConnected, setIsConnected] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const peerRef = useRef<Peer | null>(null);
  const knownLanguage = sessionStorage.getItem("knownLanguage");
  const desiredLanguage = sessionStorage.getItem("desiredLanguage");
  const username = sessionStorage.getItem("username");
  const navigate = useNavigate();

  const toggleMicrophone = () => {
    if (localVideoRef.current) {
      setMuteMicrophone((prev) => !prev);
      const localStream = localVideoRef.current.srcObject as MediaStream;
      const audioTracks = localStream.getAudioTracks();
      audioTracks.forEach((track: MediaStreamTrack) => {
        track.enabled = !track.enabled;
      });
    }
  };

  function toggleCamera() {
    if (localVideoRef.current) {
      setCameraOff((prev) => !prev);
      const localStream = localVideoRef.current.srcObject as MediaStream;
      const videoTracks = localStream.getVideoTracks();
      videoTracks.forEach((track: MediaStreamTrack) => {
        track.enabled = !track.enabled;
      });
    }
  }

  const handlePeerDisconnect = () => {
    console.log("Peer disconnected");
    setIsConnected(false);
    setTargetUsername(null);
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
  };

  const handleIncomingCall = useCallback((call: MediaConnection) => {
    call.answer(localVideoRef.current.srcObject as MediaStream);
    call.on("stream", (remoteStream) => {
      setIsConnected(true);
      remoteVideoRef.current.srcObject = remoteStream;
    });
    call.on("close", () => {
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = null;
      }
      setIsConnected(false);
      setTargetUsername(null);
    });
    peerRef.current.on("connection", (conn) => {
      conn.on("data", (data: string) => {
        if (data === "ping") {
          console.log("pong");
          return;
        }
        setTargetUsername(data);
      });

      conn.on("close", handlePeerDisconnect);
    });
  }, []);

  const callPeer = useCallback(() => {
    if (!targetPeerId) {
      console.warn("No target peer id.");
      return;
    }

    const localStream = localVideoRef.current.srcObject;
    if (!localStream) {
      console.warn("Local stream is not available");
      return;
    }

    const call = peerRef.current.call(targetPeerId, localStream as MediaStream);
    const conn = peerRef.current.connect(targetPeerId);

    conn.on("open", () => {
      conn.send(username);
    });

    conn.on("data", (data) => {
      if (data === "ping") {
        console.log("pong");
      }
    });

    call.on("stream", (remoteStream) => {
      remoteVideoRef.current.srcObject = remoteStream;
      setIsConnected(true);
    });

    call.on("close", () => {
      if (remoteVideoRef.current !== null) {
        remoteVideoRef.current.srcObject = null;
      }
      setIsConnected(false);
      setTargetUsername(null);
    });
  }, [targetPeerId, username]);

  const fetchInactiveUser = useCallback(async (_delete: boolean) => {
    const id = peerRef.current.id;
    if (!id) {
      console.warn("Peer ID is not available");
      return;
    }
    try {
      const response = await fetch(`${backendUrl}/ping_peer/${id}/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Token ${sessionStorage.getItem("token")}`,
        },
        body: JSON.stringify({ delete: _delete }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      if (response.status === 200) {
        const data = await response.json();
        console.log("in call:", data.target_peer_id != null);
      }
    } catch (error) {
      console.error(error);
    }
  }, []);

  const initializePeer = useCallback(async () => {
    const token = sessionStorage.getItem("token");
    if (!token) {
      console.error("Token is missing");
      return;
    }

    try {
      if (peerRef.current) {
        peerRef.current.destroy();
      }

      const localStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });
      localVideoRef.current.srcObject = localStream;

      peerRef.current = new Peer();
      const peer = peerRef.current;
      peer.on("open", async (id) => {
        try {
          const response = await fetch(`${backendUrl}/peer/`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Token ${token}`,
            },
            body: JSON.stringify({
              peer_id: id,
            }),
          });

          if (!response.ok) {
            if (response.status === 403) {
              alert("You are unauthorized. Redirecting to login");
              navigate("/");
            } else {
              throw new Error(`HTTP error! status: ${response.status}`);
            }
          }
          const responseData = await response.json();
          if (response.status === 200) {
            setTargetPeerId(responseData.peer_id);
            setTargetUsername(responseData.username);
          }
          if (response.status === 201) {
            peerRef.current.on("call", handleIncomingCall);
          }
          setIsUserActive(true);
        } catch (error) {
          console.error(error);
        }
      });

      peer.on("error", (err) => {
        console.error("Peer error:", err);
      });

      peer.on("disconnected", () => {
        console.log("Peer disconnected");
        fetchInactiveUser(true);
        setIsUserActive(false);
        Object.values(peer.connections).forEach(
          (connectionArray: DataConnection[]) => {
            connectionArray.forEach((connection) => {
              console.warn("connection:", connection);
              connection.close();
            });
          },
        );
        peer.destroy();
      });
    } catch (error) {
      console.error("Error initializing peer:", error);
    }
  }, [fetchInactiveUser, handleIncomingCall, navigate]);

  useEffect(() => {
    initializePeer().then(() => console.warn("peer initialized."));
    const localVideoElement = localVideoRef.current;
    const remoteVideoElement = remoteVideoRef.current;

    return () => {
      fetchInactiveUser(true);
      if (peerRef.current) {
        peerRef.current.destroy();
      }

      if (localVideoElement) {
        const localStream = localVideoElement.srcObject as MediaStream;
        if (localStream) {
          const tracks = localStream.getTracks();
          tracks.forEach((track) => track.stop()); // Зупиняє відео- та аудіотреки
        }
        localVideoElement.srcObject = null;
      }

      if (remoteVideoElement) {
        remoteVideoElement.srcObject = null;
      }
    };
  }, [fetchInactiveUser, initializePeer]);

  useEffect(() => {
    if (targetPeerId) {
      callPeer();
    } else {
      console.warn("No target peer id");
    }
  }, [callPeer, targetPeerId]);

  useEffect(() => {
    const checkActivity = setInterval(() => {
      if (isUserActive) {
        fetchInactiveUser(false);
        Object.values(peerRef.current.connections).forEach(
          (connectionArray: DataConnection[]) => {
            connectionArray.forEach((connection) => {
              if (connection.open && typeof connection.send === "function") {
                connection.send("ping");
                console.log("ping");
              }
            });
          },
        );
      } else {
        console.warn("No interval for innactive user");
      }
    }, 6000);

    return () => {
      clearInterval(checkActivity);
    };
  }, [isUserActive, fetchInactiveUser]);

  return (
    <div>
      <Header />
      <div className="icon-container">
        <div className="user-name">
          <p>{username}</p>
        </div>
        <img className="icon" src={iconImage} alt="Icon" />
      </div>

      <div className={styles.mainContainer}>
        <div className={styles.videosSection}>
          <video
            className={`${styles.videoElement1} ${
              CameraOff ? styles.backgroundImage : user1Image
            }`}
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
          />
          <video
            className={`${styles.videoElement2} ${
              CameraOff ? styles.backgroundImage : user2Image
            }`}
            ref={remoteVideoRef}
            autoPlay
            playsInline
          />
        </div>
        <div className={styles.controlsSection}>
          <div>
            <div>Username: {username}</div>
            {isConnected && oppUsername && <div>Stranger: {oppUsername}</div>}
            <div>Known Language: {knownLanguage}</div>
            <div>Desired Language: {desiredLanguage}</div>
          </div>
        </div>
      </div>
      <div className={styles.bottomToolbar}>
        <div className={styles.centerContainer}>
          <a href="#" onClick={toggleMicrophone}>
            {MuteMicrophone ? (
              <img src={microOff} alt="Microphone Off" />
            ) : (
              <img src={microOn} alt="Microphone On" />
            )}
          </a>
          <a href="#" onClick={toggleCamera}>
            {CameraOff ? (
              <img src={cameraOn} alt="Camera On" />
            ) : (
              <img src={cameraOff} alt="Camera Off" />
            )}
          </a>
          <a href="#" onClick={initializePeer}>
            <img src={next} alt="Next Logo" />
          </a>
        </div>
      </div>
      <Support />
      <AnimatedFooter />
    </div>
  );
}

export default VideoCallPage;
