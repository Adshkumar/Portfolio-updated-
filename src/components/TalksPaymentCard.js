"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

const paymentLink =
  "upi://pay?pa=6204128348-wf2c-2@axl&pn=Adarsh%20%20Kumar&mc=0000&mode=02&purpose=00";
const flippedStateKey = "talks-payment-card-flipped";

export default function TalksPaymentCard({ name }) {
  const [isFlipped, setIsFlipped] = useState(false);

  useEffect(() => {
    const restoreFlipState = () => {
      setIsFlipped(window.sessionStorage.getItem(flippedStateKey) === "true");
    };

    restoreFlipState();
    window.addEventListener("pageshow", restoreFlipState);
    return () => window.removeEventListener("pageshow", restoreFlipState);
  }, []);

  const showPaymentQr = () => {
    window.sessionStorage.setItem(flippedStateKey, "true");
    setIsFlipped(true);
  };

  const showPortrait = () => {
    window.sessionStorage.removeItem(flippedStateKey);
    setIsFlipped(false);
  };

  return (
    <figure className={`talksPortrait${isFlipped ? " isFlipped" : ""}`}>
      <div className="talksCardInner">
        <button
          className="talksCardFace talksCardFront"
          type="button"
          onClick={showPaymentQr}
          aria-label="Show payment QR code"
        >
          <Image
            className="talksPortraitImage"
            src="/adarsh-profile.png"
            alt="Adarsh Kumar outdoors on campus"
            width={1200}
            height={800}
            priority
            sizes="(max-width: 760px) 100vw, 48vw"
            style={{ objectPosition: "center 38%" }}
          />
          <span className="talksPortraitCaption">
            <span>{name}</span>
            <span>Software engineer &amp; founder</span>
          </span>
        </button>

        <div
          className="talksCardFace talksCardBack"
          aria-hidden={!isFlipped}
          inert={!isFlipped}
        >
          <p className="talksPaymentTitle">Support my work</p>
          <a
            className="talksQrLink"
            href={paymentLink}
            aria-label="Pay Adarsh Kumar using a UPI app"
          >
            <Image
              src="/talks-payment-qr.jpeg"
              alt="UPI payment QR code"
              width={768}
              height={768}
              sizes="(max-width: 760px) 58vw, 300px"
            />
          </a>
          <p className="talksPaymentHint">
            Tap the QR to open a UPI app, or scan it with your camera.
          </p>
          <button
            className="talksCardBackButton"
            type="button"
            onClick={showPortrait}
            aria-label="Show portrait side"
          >
            Back to photo
          </button>
        </div>
      </div>
    </figure>
  );
}
