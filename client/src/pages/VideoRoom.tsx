import React, { useEffect, useRef, useState } from "react";
import AgoraRTC, {
  type IAgoraRTCClient,
  type ILocalAudioTrack,
  type ILocalVideoTrack,
  type IRemoteVideoTrack,
} from "agora-rtc-sdk-ng";
import { useRoute, useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import {
  Clock,
  Mic,
  MicOff,
  Monitor,
  PhoneOff,
  ShieldCheck,
  Star,
  Video,
  VideoOff,
} from "lucide-react";
import { trpc } from "@/lib/trpc";

type CallState = "connecting" | "connected" | "disconnected" | "error";

export default function VideoRoom() {
  const [, params] = useRoute("/room/:roomName");
  const [, setLocation] = useLocation();
  const { user, isAuthenticated } = useAuth();
  const roomName = params?.roomName ?? "";

  const [callState, setCallState] = useState<CallState>("connecting");
  const [callError, setCallError] = useState<string | null>(null);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [remoteVideoTrack, setRemoteVideoTrack] = useState<IRemoteVideoTrack | null>(null);
  const [remoteParticipantPresent, setRemoteParticipantPresent] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [sessionEnded, setSessionEnded] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const clientRef = useRef<IAgoraRTCClient | null>(null);
  const microphoneTrackRef = useRef<ILocalAudioTrack | null>(null);
  const cameraTrackRef = useRef<ILocalVideoTrack | null>(null);
  const screenTrackRef = useRef<ILocalVideoTrack | null>(null);
  const localVideoRef = useRef<HTMLDivElement>(null);
  const remoteVideoRef = useRef<HTMLDivElement>(null);

  const { data: booking, error: bookingError } =
    trpc.expertisenow.getBookingByRoomName.useQuery(
      { roomName },
      { enabled: Boolean(roomName && isAuthenticated) },
    );
  const {
    data: agoraCredentials,
    error: agoraTokenError,
  } = trpc.expertisenow.getAgoraToken.useQuery(
    { roomName },
    { enabled: Boolean(roomName && isAuthenticated) },
  );
  const submitReviewMutation = trpc.expertisenow.submitReview.useMutation();

  useEffect(() => {
    if (!isAuthenticated) setLocation("/login");
  }, [isAuthenticated, setLocation]);

  useEffect(() => {
    if (!booking || !agoraCredentials || sessionEnded) return;

    let active = true;
    const client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
    clientRef.current = client;

    const handleUserPublished = async (
      remoteUser: (typeof client)["remoteUsers"][number],
      mediaType: "audio" | "video",
    ) => {
      try {
        await client.subscribe(remoteUser, mediaType);
        if (!active) return;

        if (mediaType === "video" && remoteUser.videoTrack) {
          setRemoteParticipantPresent(true);
          setRemoteVideoTrack(remoteUser.videoTrack);
        }
        if (mediaType === "audio") {
          setRemoteParticipantPresent(true);
          remoteUser.audioTrack?.play();
        }
      } catch (error) {
        console.error("[Agora] Failed to subscribe to participant media:", error);
        if (active) setCallError("Could not connect to the other participant's media.");
      }
    };

    const handleUserUnpublished = (
      remoteUser: (typeof client)["remoteUsers"][number],
      mediaType: "audio" | "video",
    ) => {
      if (mediaType === "video") {
        setRemoteVideoTrack(null);
      }
      if (mediaType === "audio") remoteUser.audioTrack?.stop();
    };

    const handleUserLeft = () => {
      setRemoteVideoTrack(null);
      setRemoteParticipantPresent(false);
    };

    client.on("user-published", handleUserPublished);
    client.on("user-unpublished", handleUserUnpublished);
    client.on("user-left", handleUserLeft);

    const joinCall = async () => {
      try {
        await client.join(
          agoraCredentials.appId,
          agoraCredentials.channel,
          agoraCredentials.token,
          agoraCredentials.uid,
        );
        if (!active) {
          await client.leave();
          return;
        }

        let microphoneTrack: ILocalAudioTrack | null = null;
        let cameraTrack: ILocalVideoTrack | null = null;

        try {
          microphoneTrack = await AgoraRTC.createMicrophoneAudioTrack();
          microphoneTrackRef.current = microphoneTrack;
        } catch (error) {
          console.warn("[Agora] Microphone is unavailable:", error);
        }

        try {
          cameraTrack = await AgoraRTC.createCameraVideoTrack();
          cameraTrackRef.current = cameraTrack;
        } catch (error) {
          console.warn("[Agora] Camera is unavailable:", error);
        }

        if (!active) {
          microphoneTrack?.close();
          cameraTrack?.close();
          await client.leave();
          return;
        }

        const localTracks = [microphoneTrack, cameraTrack].filter(
          (track): track is ILocalAudioTrack | ILocalVideoTrack => track !== null,
        );
        if (localTracks.length === 0) {
          throw new Error("Allow microphone or camera access to join the consultation.");
        }

        await client.publish(localTracks);
        cameraTrack?.play(localVideoRef.current!);
        setSecondsRemaining(booking.durationMinutes * 60);
        setCallState("connected");
      } catch (error) {
        console.error("[Agora] Failed to join consultation:", error);
        if (active) {
          setCallState("error");
          setCallError(
            error instanceof Error ? error.message : "Could not join the video call.",
          );
        }
      }
    };

    void joinCall();

    return () => {
      active = false;
      client.off("user-published", handleUserPublished);
      client.off("user-unpublished", handleUserUnpublished);
      client.off("user-left", handleUserLeft);
      microphoneTrackRef.current?.close();
      cameraTrackRef.current?.close();
      screenTrackRef.current?.close();
      microphoneTrackRef.current = null;
      cameraTrackRef.current = null;
      screenTrackRef.current = null;
      if (client.connectionState !== "DISCONNECTED") {
        void client.leave().catch(error => {
          console.error("[Agora] Failed to leave consultation:", error);
        });
      }
      if (clientRef.current === client) clientRef.current = null;
    };
  }, [agoraCredentials, booking, sessionEnded]);

  useEffect(() => {
    if (!remoteVideoTrack || !remoteVideoRef.current) return;
    remoteVideoTrack.play(remoteVideoRef.current);
    return () => remoteVideoTrack.stop();
  }, [remoteVideoTrack]);

  useEffect(() => {
    if (callState !== "connected" || sessionEnded || secondsRemaining <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsRemaining(previous => Math.max(0, previous - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [callState, secondsRemaining, sessionEnded]);

  useEffect(() => {
    if (callState === "connected" && secondsRemaining === 0 && !sessionEnded) {
      setSessionEnded(true);
      setCallState("disconnected");
      setReviewModalOpen(true);
    }
  }, [callState, secondsRemaining, sessionEnded]);

  useEffect(() => {
    if (agoraTokenError) {
      setCallState("error");
      setCallError(agoraTokenError.message);
    } else if (bookingError) {
      setCallState("error");
      setCallError(bookingError.message);
    }
  }, [agoraTokenError, bookingError]);

  const formatTime = (seconds: number) =>
    `${Math.floor(seconds / 60).toString().padStart(2, "0")}:${(seconds % 60)
      .toString()
      .padStart(2, "0")}`;

  const toggleMicrophone = async () => {
    const track = microphoneTrackRef.current;
    if (!track) {
      toast.error("Microphone is not available. Check browser permissions.");
      return;
    }
    try {
      await track.setEnabled(isAudioMuted);
      setIsAudioMuted(!isAudioMuted);
    } catch (error) {
      console.error("[Agora] Could not change microphone state:", error);
      toast.error("Could not change microphone state.");
    }
  };

  const toggleCamera = async () => {
    const track = cameraTrackRef.current;
    if (!track) {
      toast.error("Camera is not available. Check browser permissions.");
      return;
    }
    try {
      await track.setEnabled(isVideoMuted);
      setIsVideoMuted(!isVideoMuted);
    } catch (error) {
      console.error("[Agora] Could not change camera state:", error);
      toast.error("Could not change camera state.");
    }
  };

  const toggleScreenShare = async () => {
    const client = clientRef.current;
    if (!client) return;

    try {
      if (isScreenSharing) {
        const screenTrack = screenTrackRef.current;
        if (screenTrack) {
          await client.unpublish(screenTrack);
          screenTrack.close();
          screenTrackRef.current = null;
        }
        const cameraTrack = cameraTrackRef.current;
        if (cameraTrack && !isVideoMuted) await client.publish(cameraTrack);
        setIsScreenSharing(false);
        return;
      }

      const createdTrack = await AgoraRTC.createScreenVideoTrack({}, "disable");
      const screenTrack = Array.isArray(createdTrack) ? createdTrack[0] : createdTrack;
      const extraTrack = Array.isArray(createdTrack) ? createdTrack[1] : null;
      extraTrack?.close();

      const cameraTrack = cameraTrackRef.current;
      if (cameraTrack) await client.unpublish(cameraTrack);

      screenTrackRef.current = screenTrack;
      await client.publish(screenTrack);
      setIsScreenSharing(true);
      screenTrack.on("track-ended", async () => {
        try {
          await client.unpublish(screenTrack);
          screenTrack.close();
          screenTrackRef.current = null;
          if (cameraTrackRef.current && !isVideoMuted) {
            await client.publish(cameraTrackRef.current);
          }
          setIsScreenSharing(false);
        } catch (error) {
          console.error("[Agora] Failed to stop screen sharing:", error);
          toast.error("Could not stop screen sharing cleanly.");
        }
      });
    } catch (error) {
      console.error("[Agora] Screen sharing failed:", error);
      setIsScreenSharing(false);
      toast.error(
        error instanceof Error ? error.message : "Could not start screen sharing.",
      );
    }
  };

  const handleEndSession = () => {
    setSessionEnded(true);
    setCallState("disconnected");
    setReviewModalOpen(true);
  };

  const handleSubmitReview = async () => {
    if (!booking) {
      toast.error("Booking data not found for this session.");
      return;
    }
    try {
      await submitReviewMutation.mutateAsync({
        bookingId: booking.id,
        expertId: booking.expertId,
        rating,
        comment,
      });
      toast.success("Review submitted successfully!");
      setLocation(user?.role === "expert" ? "/expert-dashboard" : "/dashboard");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to submit review.");
    }
  };
  const remoteParticipantName =
    user?.role === "expert" ? "Client" : booking?.expertName ?? "Expert";

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col">
      <header className="h-16 border-b border-slate-800/80 px-6 flex items-center justify-between bg-slate-900/80">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center">
            <Video className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm font-bold">ExpertiseNow Live Consultation</h1>
            <p className={`text-[10px] flex items-center gap-1 font-medium ${callState === "connected" ? "text-emerald-400" : "text-amber-300"}`}>
              <span className={`w-2 h-2 rounded-full ${callState === "connected" ? "bg-emerald-500 animate-pulse" : "bg-amber-400"}`} />
              {callState === "connected" ? `Connected · ${roomName}` : callState === "error" ? "Connection error" : "Connecting to Agora…"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-slate-800 px-4 py-2 rounded-full border border-slate-700">
          <Clock className="w-4 h-4 text-indigo-400" />
          <span className="text-sm font-mono font-bold">{formatTime(secondsRemaining)}</span>
        </div>
        <Button onClick={handleEndSession} variant="destructive" className="bg-rose-600 hover:bg-rose-700 text-xs rounded-xl h-10">
          <PhoneOff className="w-4 h-4 mr-2" />
          End Session
        </Button>
      </header>

      <main className="flex-1 p-6 grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
        <section className="relative min-h-[350px] bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden flex items-center justify-center">
          <div ref={remoteVideoRef} className="absolute inset-0 [&>video]:h-full [&>video]:w-full [&>video]:!object-cover" />
          {!remoteVideoTrack && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-tr from-slate-900 via-indigo-950 to-slate-900">
              <div className="w-24 h-24 rounded-3xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300 font-bold text-3xl mb-4">
                {remoteParticipantName[0] ?? "E"}
              </div>
              <h2 className="font-bold">{remoteParticipantName}</h2>
              <p className="text-xs text-slate-400 mt-1">
                {remoteParticipantPresent ? "Camera is off" : "Waiting for the other participant to join"}
              </p>
            </div>
          )}
          <span className="absolute bottom-4 left-4 bg-slate-950/70 px-3 py-1.5 rounded-xl text-xs font-semibold">
            {remoteParticipantName}
          </span>
        </section>

        <section className="relative min-h-[350px] bg-slate-900 rounded-3xl border border-slate-800 overflow-hidden flex items-center justify-center">
          <div ref={localVideoRef} className="absolute inset-0 [&>video]:!object-cover [&>video]:!-scale-x-100" />
          {((isVideoMuted && !isScreenSharing) || (!cameraTrackRef.current && !isScreenSharing)) && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 pointer-events-none">
              <div className="w-24 h-24 rounded-3xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300 font-bold text-3xl mb-4">
                {user?.name?.[0] ?? "Y"}
              </div>
              <p className="text-sm text-slate-300">{isVideoMuted ? "Camera is off" : callState === "connecting" ? "Starting camera…" : "Camera unavailable"}</p>
            </div>
          )}
          <span className="absolute bottom-4 left-4 bg-slate-950/70 px-3 py-1.5 rounded-xl text-xs font-semibold">
            You ({user?.name ?? "Participant"})
          </span>
        </section>
      </main>

      {callError && (
        <div role="alert" className="mx-6 mb-4 rounded-xl border border-rose-800 bg-rose-950/60 p-3 text-sm text-rose-200">
          {callError}
          {callError.includes("not configured") && " Configure AGORA_APP_ID and AGORA_APP_CERTIFICATE on the server."}
        </div>
      )}

      <footer className="h-20 border-t border-slate-800 bg-slate-900/80 px-6 flex items-center justify-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => void toggleMicrophone()} disabled={callState !== "connected"} aria-label={isAudioMuted ? "Unmute microphone" : "Mute microphone"} className={`rounded-2xl w-12 h-12 ${isAudioMuted ? "bg-rose-600/20 text-rose-400" : "bg-slate-800 text-white hover:bg-slate-700"}`}>
          {isAudioMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </Button>
        <Button variant="ghost" size="icon" onClick={() => void toggleCamera()} disabled={callState !== "connected"} aria-label={isVideoMuted ? "Turn camera on" : "Turn camera off"} className={`rounded-2xl w-12 h-12 ${isVideoMuted ? "bg-rose-600/20 text-rose-400" : "bg-slate-800 text-white hover:bg-slate-700"}`}>
          {isVideoMuted ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
        </Button>
        <Button variant="ghost" size="icon" onClick={() => void toggleScreenShare()} disabled={callState !== "connected"} aria-label={isScreenSharing ? "Stop screen sharing" : "Share screen"} className={`rounded-2xl w-12 h-12 ${isScreenSharing ? "bg-indigo-600 text-white" : "bg-slate-800 text-white hover:bg-slate-700"}`}>
          <Monitor className="w-5 h-5" />
        </Button>
        <div className="flex items-center gap-2 text-xs text-slate-400 ml-3">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          Agora encrypted media
        </div>
      </footer>

      {reviewModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-8 shadow-2xl">
            <h2 className="text-xl font-extrabold mb-2 text-center">Session Ended</h2>
            <p className="text-xs text-slate-400 text-center mb-6">Leave a review for this consultation.</p>
            <div className="flex justify-center gap-2 mb-6">
              {[1, 2, 3, 4, 5].map(value => (
                <button key={value} type="button" onClick={() => setRating(value)} aria-label={`${value} stars`} className={`p-2 rounded-xl ${value <= rating ? "text-amber-400" : "text-slate-600"}`}>
                  <Star className="w-8 h-8 fill-current" />
                </button>
              ))}
            </div>
            <textarea rows={3} placeholder="Share how the expert helped you…" value={comment} onChange={event => setComment(event.target.value)} className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 mb-5" />
            <Button onClick={() => void handleSubmitReview()} disabled={submitReviewMutation.isPending} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl h-12">
              {submitReviewMutation.isPending ? "Submitting…" : "Submit Review & Return to Dashboard"}
            </Button>
            <button type="button" onClick={() => setLocation(user?.role === "expert" ? "/expert-dashboard" : "/dashboard")} className="w-full mt-3 text-xs text-slate-400 hover:text-white">
              Skip review
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
