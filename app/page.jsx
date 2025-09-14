"use client";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ArrowRight, Phone, MessageCircle, PhoneOff } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export default function Home() {
  const [vapi, setVapi] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [call, setCall] = useState(null);
  const [callStatus, setCallStatus] = useState("disconnected");

  // Initialize Vapi client
  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_VAPI_API_KEY) {
      console.error("⚠️ Missing NEXT_PUBLIC_VAPI_API_KEY in .env.local");
      return;
    }

    const initializeVapi = async () => {
      try {
        const VapiModule = await import("@vapi-ai/web");
        const Vapi = VapiModule.default;
        const client = new Vapi(process.env.NEXT_PUBLIC_VAPI_API_KEY);
        setVapi(client);
        console.log("✅ Vapi initialized successfully");
      } catch (error) {
        console.error("❌ Error initializing Vapi:", error);
      }
    };

    initializeVapi();

    // Cleanup on unmount
    return () => {
      if (call) {
        endCallProperly();
      }
    };
  }, []);

  // Proper call termination function
  const endCallProperly = async () => {
    if (!vapi) return;
    
    try {
      // Use Vapi's stop method directly
      await vapi.stop();
      console.log("✅ Call properly terminated");
    } catch (error) {
      console.error("❌ Error ending call:", error);
    } finally {
      setIsLoading(false);
      setCallStatus("disconnected");
      setCall(null);
    }
  };

  // Handle conversation completion
  const handleConversationCompleted = async (data) => {
    console.log("📞 Conversation finished:", data);
    const { name, phone, date, time, topic } = data.metadata || {};

    if (!name || !date || !time) {
      console.error("⚠️ Missing required data from AI Agent");
      alert("We couldn't capture all your details. Please try again.");
      return;
    }

    try {
      const res = await fetch("/api/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone, date, time, topic }),
      });

      const result = await res.json();

      if (res.ok) {
        alert("✅ Appointment booked and added to Google Calendar!");
      } else {
        console.error("❌ Backend error:", result.error);
        alert("❌ Failed to book appointment: " + (result.error || "Unknown error"));
      }
    } catch (err) {
      console.error("❌ Error sending data to backend:", err);
      alert("❌ Network error. Please check your connection.");
    }
  };

  const handleCallStarted = (data) => {
    console.log("📞 Call started:", data);
    setCallStatus("connected");
  };

  const handleCallEnded = (data) => {
    console.log("📞 Call ended:", data);
    setIsLoading(false);
    setCallStatus("ended");
    setCall(null);
    
    setTimeout(() => {
      setCallStatus("disconnected");
    }, 2000);
  };

  const handleCallError = (error) => {
    console.error("❌ Call error:", error);
    setIsLoading(false);
    setCallStatus("disconnected");
    setCall(null);
    alert("❌ Call failed. Please try again.");
  };

  // Handle call start
  const handleStartCall = async () => {
    if (!vapi) {
      alert("Please wait, initializing call system...");
      return;
    }

    if (!process.env.NEXT_PUBLIC_VAPI_AGENT_ID) {
      alert("Configuration error. Please contact support.");
      return;
    }

    setIsLoading(true);
    setCallStatus("connecting");
    
    try {
      console.log("🚀 Starting call with agent:", process.env.NEXT_PUBLIC_VAPI_AGENT_ID);
      
      // Start the call with proper event listeners
      const newCall = await vapi.start(process.env.NEXT_PUBLIC_VAPI_AGENT_ID);
      
      if (!newCall) {
        throw new Error("Failed to start call - no call object returned");
      }
      
      setCall(newCall);

      // Set up event listeners using Vapi's global event system
      vapi.on("call-started", handleCallStarted);
      vapi.on("conversation-completed", handleConversationCompleted);
      vapi.on("call-ended", handleCallEnded);
      vapi.on("error", handleCallError);

    } catch (error) {
      console.error("❌ Error starting call:", error);
      setIsLoading(false);
      setCallStatus("disconnected");
      setCall(null);
      alert("❌ Failed to start call. Please try again.");
    }
  };

  // Handle call end - FIXED VERSION
  const handleEndCall = async () => {
    if (!vapi) {
      console.error("⚠️ Vapi not initialized");
      return;
    }

    try {
      setCallStatus("ending");
      
      // Use Vapi's stop method instead of call.stop()
      await vapi.stop();
      
      console.log("✅ Call ended successfully");
      
      // Clean up event listeners
      vapi.off("call-started", handleCallStarted);
      vapi.off("conversation-completed", handleConversationCompleted);
      vapi.off("call-ended", handleCallEnded);
      vapi.off("error", handleCallError);
      
    } catch (error) {
      console.error("❌ Error ending call:", error);
    } finally {
      setIsLoading(false);
      setCallStatus("disconnected");
      setCall(null);
    }
  };

  // Get status badge color
  const getStatusColor = () => {
    switch (callStatus) {
      case "connected": return "bg-green-500";
      case "connecting": return "bg-yellow-500";
      case "ending": return "bg-orange-500";
      case "ended": return "bg-blue-500";
      default: return "bg-gray-500";
    }
  };

  // Get status text
  const getStatusText = () => {
    switch (callStatus) {
      case "connected": return "Connected to Agent";
      case "connecting": return "Connecting...";
      case "ending": return "Ending Call...";
      case "ended": return "Call Ended";
      default: return "Ready to Call";
    }
  };

  return (
    <div className="bg-background">
      {/* Call Status Indicator */}
      {callStatus !== "disconnected" && (
        <div className="fixed top-4 right-4 z-50">
          <div className={`${getStatusColor()} text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2`}>
            <div className="w-3 h-3 rounded-full bg-white animate-pulse"></div>
            <span className="text-sm font-medium">{getStatusText()}</span>
            {callStatus === "connected" && (
              <Button
                onClick={handleEndCall}
                variant="destructive"
                size="sm"
                className="ml-2 h-8 px-3"
              >
                <PhoneOff className="h-4 w-4 mr-1" />
                End Call
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section className="relative overflow-hidden py-32">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <Badge
                variant="outline"
                className="bg-blue-900/30 border-blue-700/30 px-4 py-2 text-blue-400 text-sm font-medium"
              >
                Legal expertise made accessible
              </Badge>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight">
                Connect with expert lawyers <br />
                <span className="bg-gradient-to-r from-blue-400 to-blue-600 bg-clip-text text-transparent">
                  on your schedule
                </span>
              </h1>
              <p className="text-muted-foreground text-lg md:text-xl max-w-md">
                Book consultations, get legal advice, and manage your case all in one secure platform designed for your legal needs.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Button
                  asChild
                  size="lg"
                  className="bg-blue-600 text-white hover:bg-blue-700"
                >
                  <Link href="/onboarding">
                    Find Your Lawyer <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>

            <div className="relative h-[400px] lg:h-[500px] rounded-xl overflow-hidden">
              <Image
                src="/lawyer-hero.jpg"
                alt="Lawyer consultation"
                fill
                priority
                className="object-cover rounded-xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Agent Communication Section */}
      <section className="py-16 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Need Guidance Finding the Right Lawyer?
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              Talk to our legal concierge, share your requirements, and we'll connect you with the perfect legal expert for your specific needs.
            </p>
          </div>

          <div className="max-w-4xl mx-auto">
            <Card className="bg-gradient-to-r from-blue-900/20 to-blue-950/10 border-blue-800/30">
              <CardContent className="p-8 md:p-12">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
                  <div className="space-y-6">
                    <div className="flex items-center">
                      <div className="bg-blue-900/20 p-3 rounded-full mr-4">
                        <MessageCircle className="h-8 w-8 text-blue-400" />
                      </div>
                      <div>
                        <h3 className="text-xl font-semibold text-white">Share Your Details</h3>
                        <p className="text-muted-foreground">Tell us about your legal needs</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center">
                      <div className="bg-blue-900/20 p-3 rounded-full mr-4">
                        <svg 
                          className="h-8 w-8 text-blue-400" 
                          fill="none" 
                          stroke="currentColor" 
                          viewBox="0 0 24 24" 
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path 
                            strokeLinecap="round" 
                            strokeLinejoin="round" 
                            strokeWidth="2" 
                            d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z"
                          ></path>
                        </svg>
                      </div>
                      <div>
                        <h3 className="text-xl font-semibold text-white">We'll Communicate</h3>
                        <p className="text-muted-foreground">Our team will contact you shortly</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center">
                      <div className="bg-blue-900/20 p-3 rounded-full mr-4">
                        <svg 
                          className="h-8 w-8 text-blue-400" 
                          fill="none" 
                          stroke="currentColor" 
                          viewBox="0 0 24 24" 
                          xmlns="http://www.w3.org2000/svg"
                        >
                          <path 
                            strokeLinecap="round" 
                            strokeLinejoin="round" 
                            strokeWidth="2" 
                            d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                          ></path>
                        </svg>
                      </div>
                      <div>
                        <h3 className="text-xl font-semibold text-white">Get Matched</h3>
                        <p className="text-muted-foreground">We'll find the right lawyer for you</p>
                      </div>
                    </div>
                  </div>
                  
                  <div className="text-center">
                    <div className="bg-blue-900/10 p-8 rounded-2xl border border-blue-800/30">
                      <div className="bg-blue-900/20 p-4 rounded-full inline-flex items-center justify-center mb-6">
                        <Phone className="h-10 w-10 text-blue-400" />
                      </div>
                      <h3 className="text-2xl font-bold text-white mb-4">Start a Call</h3>
                      <p className="text-muted-foreground mb-6">
                        Speak directly with our legal concierge to discuss your requirements
                      </p>
                      
                      {callStatus === "connected" ? (
                        <Button
                          onClick={handleEndCall}
                          variant="destructive"
                          className="py-6 px-8 text-lg"
                        >
                          <PhoneOff className="mr-2 h-5 w-5" /> End Call
                        </Button>
                      ) : (
                        <Button
                          onClick={handleStartCall}
                          disabled={isLoading || callStatus === "connecting" || callStatus === "ending"}
                          className="bg-blue-600 hover:bg-blue-700 text-white py-6 px-8 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {isLoading || callStatus === "connecting" ? (
                            <>
                              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                              {callStatus === "connecting" ? "Connecting..." : "Starting..."}
                            </>
                          ) : (
                            <>
                              <Phone className="mr-2 h-5 w-5" /> Start Call Now
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>
    </div>
  );
}