"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Download,
  Heart,
  ImagePlus,
  Leaf,
  LockKeyhole,
  Package,
  Paintbrush,
  PawPrint,
  ShieldCheck,
  Sparkles,
  Truck,
  Upload,
  X,
  ZoomIn,
} from "lucide-react";
import {
  acceptedTypes,
  Catalog,
  MAX_FILE_SIZE,
  money,
  PortraitStyle,
  Product,
  styles,
} from "@/lib/catalog";
const Payment = dynamic(() => import("./payment"), {
  ssr: false,
  loading: () => <p className="muted">Preparing secure checkout…</p>,
});
type Session = { id: string; sessionId: string };
const faqs = [
  [
    "What makes a great pet photo?",
    "A clear photo taken at your pet’s eye level, in natural light, works best. Make sure their face and ears are visible. One pet per portrait, please. JPG, PNG, and WebP files up to 4 MB are welcome.",
  ],
  [
    "How is my portrait made?",
    "We use your photo as the reference to create an AI-assisted portrait in your chosen style. A real person prepares and reviews every piece before delivery. The examples on this page are sample artwork, not customer orders.",
  ],
  [
    "When will I receive my portrait?",
    "Your digital portrait is usually ready in 3–5 business days. For canvas orders, allow a further 7–14 business days after artwork approval for production and US delivery. These are estimates, and we’ll contact you if more time is needed.",
  ],
  [
    "Can I request a change?",
    "Yes. One small revision is included. Reply to your delivery email within 7 days with the changes you’d like. A different photo or a completely new style may require a new order.",
  ],
  [
    "What if there’s a problem with my order?",
    "Contact the studio before we begin if you need to cancel. Personalized work is generally non-returnable once creation starts, except where law requires otherwise. If your canvas arrives damaged or incorrect, contact us with photos within 14 days so we can arrange a replacement or appropriate refund.",
  ],
  [
    "Can you create portraits of cats and other pets?",
    "Absolutely. Dogs, cats, rabbits, birds, and all the companions in between are welcome. Simply upload a clear photo of your pet. Each portrait features one pet.",
  ],
];
export default function Storefront({ catalog }: { catalog: Catalog }) {
  const [product, setProduct] = useState<Product>("digital");
  const [style, setStyle] = useState<PortraitStyle>("watercolor");
  const [gallery, setGallery] = useState("watercolor");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState<Record<string, string> | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [zoom, setZoom] = useState(false);
  const [notes, setNotes] = useState(false);
  const [photoTips, setPhotoTips] = useState(false);
  const [compare, setCompare] = useState(48);
  const fileInput = useRef<HTMLInputElement>(null);
  const startedAt = useRef(Date.now());
  const dialog = useRef<HTMLDialogElement>(null);
  const zoomDialog = useRef<HTMLDialogElement>(null);
  const total =
    catalog[product] + (product === "canvas" ? catalog.shipping : 0);
  useEffect(() => {
    if (!file) {
      setPreview("");
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  useEffect(() => {
    if (review) dialog.current?.showModal();
    else dialog.current?.close();
  }, [review]);
  useEffect(() => {
    if (zoom) zoomDialog.current?.showModal();
    else zoomDialog.current?.close();
  }, [zoom]);
  function chooseFile(f?: File) {
    setError("");
    if (!f) return;
    if (!acceptedTypes.includes(f.type)) {
      setError("Please choose a JPG, PNG, or WebP photo.");
      return;
    }
    if (f.size > MAX_FILE_SIZE || !f.size) {
      setError("Choose a photo smaller than 4 MB.");
      return;
    }
    setFile(f);
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (!file) {
      setError("Add a photo of your pet to continue.");
      fileInput.current?.focus();
      return;
    }
    const form = new FormData(e.currentTarget);
    const values = Object.fromEntries(form.entries()) as Record<string, string>;
    setReview(values);
  }
  async function checkout() {
    if (!review || !file || busy) return;
    setBusy(true);
    setError("");
    try {
      const data = new FormData();
      data.set("photo", file);
      data.set(
        "details",
        JSON.stringify({
          product,
          style,
          email: review.email,
          petName: review.petName || "",
          instructions: review.instructions || "",
          consent: true,
          website: review.website || "",
          startedAt: startedAt.current,
          shipping:
            product === "canvas"
              ? {
                  name: review.name,
                  line1: review.line1,
                  line2: review.line2 || "",
                  city: review.city,
                  region: review.region,
                  postalCode: review.postalCode,
                  country: "US",
                }
              : undefined,
        }),
      );
      const response = await fetch("/api/orders", {
        method: "POST",
        body: data,
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(
          result.error || "We couldn’t prepare checkout. Please try again.",
        );
      setSession(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  const art = (type: string, className = "") =>
    type === "watercolor" ? (
      <Image
        src="/images/watercolor-portrait.webp"
        alt="Sample watercolor golden retriever portrait in a natural oak display frame"
        width={1400}
        height={933}
        priority={className === "gallery-art"}
        className={className}
      />
    ) : (
      <div
        role="img"
        aria-label={`Sample golden retriever ${type === "photo" ? "reference photo" : `${type} portrait`}`}
        className={`style-art art-${type} ${className}`}
      />
    );
  return (
    <main id="main">
      <div className="breadcrumb">
        <Link href="/">The portrait studio</Link>
        <span>/</span>
        <span>Custom pet portraits</span>
      </div>
      <section className="product-section" id="customize">
        <div className="gallery-column">
          <div className="gallery-sticky">
            <div className="main-gallery">
              {art(gallery, "gallery-art")}
              <span className="gallery-badge">
                <Sparkles size={13} /> One of a kind. Just like them.
              </span>
              <button
                type="button"
                className="zoom-button"
                aria-label="Enlarge sample artwork"
                onClick={() => setZoom(true)}
              >
                <ZoomIn size={19} />
              </button>
              <div className="art-caption">
                <span>
                  A little masterpiece,
                  <br />
                  <i>a whole lot of them.</i>
                </span>
                <PawPrint size={27} strokeWidth={1.3} />
              </div>
            </div>
            <div className="gallery-thumbnails">
              {[
                { id: "watercolor", label: "The watercolor" },
                { id: "royal", label: "The royal" },
                { id: "cartoon", label: "The cartoon" },
                { id: "photo", label: "The original" },
              ].map((item) => (
                <button
                  key={item.id}
                  className={
                    gallery === item.id ? "thumbnail active" : "thumbnail"
                  }
                  onClick={() => setGallery(item.id)}
                  aria-label={`View ${item.label}`}
                  aria-pressed={gallery === item.id}
                >
                  {art(item.id)}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
            <p className="gallery-disclaimer">
              Illustrative sample artwork · Display frame not included
            </p>
            <div className="gallery-promise">
              <Heart size={21} />
              <div>
                <strong>More than a portrait. Their kind of forever.</strong>
                <p>
                  That head tilt. Those eyes. The little things you love,
                  <br className="desktop-only" /> turned into something you can
                  keep.
                </p>
              </div>
            </div>
          </div>
        </div>
        <div className="product-details">
          <div className="eyebrow">
            <span className="small-line" /> A LOVE LIKE NO OTHER
          </div>
          <h1>
            Their personality.
            <br />
            <em>Beautifully portrayed.</em>
          </h1>
          <p className="product-intro">
            Your favorite face, reimagined as a work of art.
            <br className="desktop-only" /> A personal keepsake for your very
            best friend.
          </p>
          <div className="benefit-row">
            <span>
              <Paintbrush size={14} /> Made just for your pet
            </span>
            <span>
              <Heart size={14} /> Personally reviewed
            </span>
          </div>
          <div className="product-divider" />
          <form onSubmit={submit}>
            <fieldset>
              <legend>
                <span className="step-number">01</span> Choose your keepsake
              </legend>
              <div className="product-options">
                {(["digital", "canvas"] as Product[]).map((p) => (
                  <button
                    type="button"
                    key={p}
                    aria-pressed={product === p}
                    className={`product-option ${product === p ? "selected" : ""}`}
                    onClick={() => setProduct(p)}
                  >
                    <span className="option-icon">
                      {p === "digital" ? (
                        <Download size={21} />
                      ) : (
                        <ImagePlus size={21} />
                      )}
                    </span>
                    <span className="option-copy">
                      <strong>
                        {p === "digital"
                          ? "Digital Portrait"
                          : "Canvas + Digital"}
                      </strong>
                      <small>
                        {p === "digital"
                          ? "High-resolution, ready to print"
                          : `${catalog.canvasSize} canvas + your digital file`}
                      </small>
                    </span>
                    <span className="option-price">
                      {money(catalog[p])}
                      <span className="radio-dot">
                        {product === p && <Check size={10} strokeWidth={3} />}
                      </span>
                    </span>
                    {p === "canvas" && (
                      <span className="option-label">A forever keepsake</span>
                    )}
                  </button>
                ))}
              </div>
              <p className="selection-note">
                {product === "digital" ? (
                  <>
                    <Download size={12} /> Yours to print, share, and treasure.
                    Delivered by email.
                  </>
                ) : (
                  <>
                    <Truck size={13} /> {catalog.shippingPolicy}
                  </>
                )}
              </p>
            </fieldset>
            <fieldset id="the-styles">
              <legend>
                <span className="step-number">02</span> Find their style{" "}
                <span className="legend-aside">
                  {styles.find((s) => s.id === style)?.name}
                </span>
              </legend>
              <div className="style-options">
                {styles.map((s) => (
                  <button
                    type="button"
                    key={s.id}
                    className={`style-option ${style === s.id ? "selected" : ""}`}
                    aria-label={s.name}
                    aria-pressed={style === s.id}
                    onClick={() => {
                      setStyle(s.id);
                      setGallery(s.id);
                    }}
                  >
                    <div className="style-image">
                      {art(s.id)}
                      <span className="style-check">
                        <Check size={12} strokeWidth={3} />
                      </span>
                    </div>
                    <strong>{s.name}</strong>
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>
                <span className="step-number">03</span> Meet the muse{" "}
                <button
                  className="text-button"
                  type="button"
                  onClick={() => setPhotoTips((v) => !v)}
                  aria-expanded={photoTips}
                >
                  Photo tips <ArrowUpRight size={12} />
                </button>
              </legend>
              {photoTips && (
                <p className="tip-box">
                  Natural light, a clear face, and a little personality. Choose
                  a photo at eye level with both ears visible. One pet per
                  portrait works best.
                </p>
              )}
              <div
                className={`upload-area ${dragging ? "dragging" : ""} ${file ? "has-file" : ""}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  chooseFile(e.dataTransfer.files[0]);
                }}
              >
                {preview ? (
                  <>
                    <Image
                      src={preview}
                      alt="Your uploaded pet photo"
                      width={70}
                      height={70}
                      unoptimized
                    />
                    <div>
                      <strong>{file?.name}</strong>
                      <small>Your muse is looking good.</small>
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => fileInput.current?.click()}
                      >
                        Choose another photo
                      </button>
                    </div>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label="Remove photo"
                      onClick={() => {
                        setFile(null);
                        if (fileInput.current) fileInput.current.value = "";
                      }}
                    >
                      <X size={16} />
                    </button>
                  </>
                ) : (
                  <>
                    <span className="upload-icon">
                      <Upload size={22} strokeWidth={1.5} />
                    </span>
                    <button
                      type="button"
                      className="upload-link"
                      onClick={() => fileInput.current?.click()}
                    >
                      Upload your pet’s photo <span>or drag & drop</span>
                    </button>
                    <small>JPG, PNG or WebP · Up to 4 MB</small>
                  </>
                )}
                <input
                  ref={fileInput}
                  className="sr-only"
                  aria-label="Upload your pet’s photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => chooseFile(e.target.files?.[0])}
                />
              </div>
              <p className="upload-private">
                <LockKeyhole size={11} /> Your photos stay private. Always.
              </p>
            </fieldset>
            <div className="personal-fields">
              <label htmlFor="petName">
                Their name <span>(optional)</span>
              </label>
              <input
                id="petName"
                name="petName"
                placeholder="e.g. Charlie"
                maxLength={60}
              />
              <button
                type="button"
                className="notes-toggle"
                onClick={() => setNotes((v) => !v)}
                aria-expanded={notes}
              >
                <span>
                  Anything we should know? <span>(optional)</span>
                </span>
                <ChevronDown size={15} className={notes ? "rotated" : ""} />
              </button>
              {notes && (
                <textarea
                  name="instructions"
                  aria-label="Special instructions"
                  rows={3}
                  maxLength={1500}
                  placeholder="A favorite detail, a special request, a little about their personality…"
                />
              )}
              <label htmlFor="email">Your email</label>
              <input
                id="email"
                name="email"
                type="email"
                required
                maxLength={254}
                placeholder="Where we’ll send their masterpiece"
                autoComplete="email"
              />
            </div>
            {product === "canvas" && (
              <fieldset className="shipping-fields">
                <legend>
                  <Truck size={16} /> Where should their canvas go?
                </legend>
                <p className="muted">
                  Your delivery address, separate from your payment details. US
                  delivery only.
                </p>
                <label>
                  Full name
                  <input
                    name="name"
                    required
                    maxLength={100}
                    autoComplete="shipping name"
                  />
                </label>
                <label>
                  Street address
                  <input
                    name="line1"
                    required
                    maxLength={150}
                    autoComplete="shipping address-line1"
                  />
                </label>
                <label>
                  Apartment, suite, etc. <span>(optional)</span>
                  <input
                    name="line2"
                    maxLength={150}
                    autoComplete="shipping address-line2"
                  />
                </label>
                <div className="field-grid">
                  <label>
                    City
                    <input
                      name="city"
                      required
                      maxLength={100}
                      autoComplete="shipping address-level2"
                    />
                  </label>
                  <label>
                    State
                    <input
                      name="region"
                      required
                      minLength={2}
                      maxLength={100}
                      autoComplete="shipping address-level1"
                    />
                  </label>
                </div>
                <div className="field-grid">
                  <label>
                    ZIP code
                    <input
                      name="postalCode"
                      required
                      pattern="[0-9]{5}(-[0-9]{4})?"
                      title="Use a 5-digit US ZIP code"
                      autoComplete="shipping postal-code"
                    />
                  </label>
                  <label>
                    Country
                    <input value="United States" readOnly />
                  </label>
                </div>
              </fieldset>
            )}
            <div className="honeypot" aria-hidden="true">
              <label>
                Website
                <input name="website" tabIndex={-1} autoComplete="off" />
              </label>
            </div>
            <label className="consent">
              <input type="checkbox" name="consent" required />
              <span>
                I own or have permission to use this photo and agree to the{" "}
                <Link href="/policies/terms" target="_blank">
                  terms
                </Link>{" "}
                and{" "}
                <Link href="/policies/privacy" target="_blank">
                  privacy policy
                </Link>
                .
              </span>
            </label>
            {error && !review && (
              <p role="alert" className="form-error">
                {error}
              </p>
            )}
            <button className="button primary buy-button" type="submit">
              <span>Create my pet’s portrait</span>
              <span>
                {money(total)} <ArrowRight size={18} />
              </span>
            </button>
            <div className="checkout-trust">
              <span>
                <ShieldCheck size={13} /> Secure checkout
              </span>
              <span>
                <CheckCircle2 size={13} /> One small revision included
              </span>
            </div>
            <p className="delivery-note">
              <Package size={14} />{" "}
              {product === "digital"
                ? `Digital delivery in ${catalog.digitalDelivery}`
                : `${catalog.canvasDelivery}. ${catalog.shipping ? `${money(catalog.shipping)} shipping included in total.` : "US shipping included."}`}
            </p>
          </form>
        </div>
      </section>
      <div className="value-strip">
        <span>
          <Paintbrush /> Made to be personal
        </span>
        <span>
          <Leaf /> Thoughtfully created
        </span>
        <span>
          <Download /> A digital file with every order
        </span>
        <span>
          <Heart /> A gift full of meaning
        </span>
      </div>
      <section className="how-section section-container" id="how-it-works">
        <div className="section-heading">
          <div className="eyebrow">
            FROM A FAVORITE PHOTO TO A FOREVER KEEPSAKE
          </div>
          <h2>
            A little photo.
            <br className="mobile-only" /> Something <em>extraordinary.</em>
          </h2>
          <p>Three simple steps. One very special portrait.</p>
        </div>
        <div className="steps-grid">
          {[
            {
              n: "01",
              icon: <Upload />,
              title: "Send us your favorite face",
              copy: "Upload a clear photo of your pet. The head tilt, the goofy grin — we love it all.",
            },
            {
              n: "02",
              icon: <Paintbrush />,
              title: "Make it their kind of art",
              copy: "Pick a style that feels like them. We create and personally review their AI-assisted portrait.",
            },
            {
              n: "03",
              icon: <Heart />,
              title: "Keep them close, always",
              copy: "Receive your high-resolution artwork by email, or add a canvas for a place on your wall.",
            },
          ].map((s) => (
            <div className="process-step" key={s.n}>
              <div className="process-top">
                <span>{s.n}</span>
                <div>{s.icon}</div>
              </div>
              <h3>{s.title}</h3>
              <p>{s.copy}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="story-section section-container">
        <div className="comparison">
          <div className="compare-after">{art("watercolor")}</div>
          <div
            className="compare-before"
            style={{ clipPath: `inset(0 ${100 - compare}% 0 0)` }}
          >
            {art("photo")}
          </div>
          <div className="compare-line" style={{ left: `${compare}%` }}>
            <span>↔</span>
          </div>
          <input
            type="range"
            min={5}
            max={95}
            value={compare}
            onChange={(e) => setCompare(Number(e.target.value))}
            aria-label="Compare sample reference photo and sample portrait"
          />
          <span className="compare-label before">THE PHOTO</span>
          <span className="compare-label after">THE PORTRAIT</span>
        </div>
        <div className="story-copy">
          <div className="eyebrow">NOT JUST A PET. YOUR WHOLE HEART.</div>
          <h2>
            Some faces deserve
            <br />a place <em>on your wall.</em>
          </h2>
          <p>
            They turn ordinary days into the good ones. They’re your walking
            buddy, your quiet company, your happiest hello.
          </p>
          <p>
            Give all that personality a little permanence. A portrait that feels
            like them — and means everything to you.
          </p>
          <a href="#customize" className="text-cta">
            Make something meaningful <ArrowRight size={17} />
          </a>
          <small>Sample transformation · Illustrative artwork</small>
        </div>
      </section>
      <section className="faq-section section-container" id="faqs">
        <div>
          <div className="eyebrow">A LITTLE MORE TO KNOW</div>
          <h2>
            Good questions.
            <br />
            <em>Thoughtful answers.</em>
          </h2>
          <p>Need a hand with something else?</p>
          <Link className="text-cta" href="/contact">
            Say hello to the studio <ArrowUpRight size={15} />
          </Link>
        </div>
        <div className="faq-list">
          {faqs.map(([q, a], i) => (
            <details key={q}>
              <summary>
                {q}
                <span>+</span>
              </summary>
              <p>
                {i === 2
                  ? `Your digital portrait is usually ready in ${catalog.digitalDelivery}. For canvas orders, allow ${catalog.canvasDelivery}. These are estimates; we’ll contact you if more time is needed.`
                  : a}
              </p>
            </details>
          ))}
        </div>
      </section>
      <section className="closing-cta">
        <PawPrint size={29} strokeWidth={1.2} />
        <h2>
          For your favorite <em>little soul.</em>
        </h2>
        <p>Make a keepsake as special as the love you share.</p>
        <a href="#customize" className="button primary">
          Create their portrait <ArrowUpRight size={17} />
        </a>
      </section>
      <dialog
        ref={zoomDialog}
        className="zoom-overlay"
        aria-label="Sample artwork"
        onCancel={() => setZoom(false)}
        onClick={() => setZoom(false)}
      >
        <button
          className="zoom-close icon-button"
          onClick={() => setZoom(false)}
          aria-label="Close artwork"
        >
          <X />
        </button>
        <div>{art(gallery)}</div>
      </dialog>
      <dialog
        ref={dialog}
        className="checkout-dialog"
        onCancel={() => {
          setReview(null);
          setSession(null);
          setError("");
        }}
      >
        <button
          className="dialog-close icon-button"
          aria-label="Close checkout"
          onClick={() => {
            setReview(null);
            setSession(null);
            setError("");
          }}
        >
          <X size={20} />
        </button>
        <div className="eyebrow">
          MADE ESPECIALLY FOR{" "}
          {review?.petName?.toUpperCase() || "YOUR BEST FRIEND"}
        </div>
        <h2>{session ? "One step closer." : "Their portrait, your way."}</h2>
        {review && (
          <>
            <div className="order-review">
              {preview && (
                <Image
                  src={preview}
                  width={84}
                  height={84}
                  alt="Your pet photo"
                  unoptimized
                />
              )}
              <div>
                <strong>
                  {product === "digital"
                    ? "Digital Portrait"
                    : "Canvas + Digital Portrait"}
                </strong>
                <p>
                  {styles.find((s) => s.id === style)?.name}
                  {review.petName ? ` · ${review.petName}` : ""}
                </p>
                <small>{review.email}</small>
              </div>
              <strong>{money(total)}</strong>
            </div>
            {review.instructions && (
              <p className="review-notes">Your note: {review.instructions}</p>
            )}
            {product === "canvas" && (
              <p className="review-address">
                Ship to: {review.name}, {review.line1}
                {review.line2 ? `, ${review.line2}` : ""}, {review.city},{" "}
                {review.region} {review.postalCode}, US
                <br />
                {catalog.shipping
                  ? `${money(catalog.shipping)} shipping included in total.`
                  : "US shipping included."}
              </p>
            )}
            {session ? (
              <Payment session={session} email={review.email} />
            ) : !catalog.live ? (
              <div className="preview-notice">
                <Sparkles size={22} />
                <h3>A little preview of what’s to come.</h3>
                <p>
                  The studio isn’t taking orders just yet. You can explore all
                  the options, but no payment will be taken and your photo has
                  not been uploaded.
                </p>
                <button
                  type="button"
                  className="button primary"
                  onClick={() => setReview(null)}
                >
                  Keep personalizing <ArrowRight size={17} />
                </button>
              </div>
            ) : product === "canvas" && !catalog.canvasEnabled ? (
              <p className="tip-box">
                Canvas orders are coming soon. Choose a digital portrait to
                continue.
              </p>
            ) : (
              <>
                <p className="muted">
                  Please check your details. Your photo will be saved privately
                  when you continue to payment. Any applicable tax or payment
                  fees will be shown by Whop before you pay.
                </p>
                <button
                  className="button primary full-width"
                  onClick={checkout}
                  disabled={busy}
                >
                  {busy
                    ? "Preparing your portrait order…"
                    : "Continue to secure payment"}
                  <LockKeyhole size={16} />
                </button>
              </>
            )}
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
          </>
        )}
      </dialog>
    </main>
  );
}
