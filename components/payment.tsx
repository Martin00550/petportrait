"use client";
import { WhopCheckoutEmbed } from "@whop/checkout/react";
import { useState } from "react";
export default function Payment({
  session,
  email,
}: {
  session: { id: string; sessionId: string };
  email: string;
}) {
  const [error, setError] = useState("");
  return (
    <>
      <WhopCheckoutEmbed
        sessionId={session.sessionId}
        theme="light"
        themeOptions={{ accentColor: "#2f4a3e", borderRadius: 8 }}
        prefill={{ email }}
        skipRedirect
        onComplete={() => {
          window.location.assign(`/thank-you?order=${session.id}`);
        }}
        onPaymentError={() =>
          setError(
            "Payment wasn’t completed. Please check your details and try again. You won’t receive a portrait until payment is confirmed.",
          )
        }
      />
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
    </>
  );
}
