import { useState } from "react";
import toast from "react-hot-toast";
import site from "../config/site";
import { useAuth } from "../context/AuthContext";
import { send as sendContactMessage } from "../api/contact";
import { getErrorMessage } from "../api/errors";
import { isValidEmail, validateMessage } from "../utils/validators";

function ContactForm({ initialName, initialEmail }) {
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");

    const trimmedName = name.trim();
    if (!trimmedName) {
      const msg = "Name is required";
      setFormError(msg);
      toast.error(msg);
      return;
    }
    if (trimmedName.length > 100) {
      const msg = "Name must be 100 characters or fewer";
      setFormError(msg);
      toast.error(msg);
      return;
    }

    const emailError = isValidEmail(email);
    if (emailError) {
      setFormError(emailError);
      toast.error(emailError);
      return;
    }

    const trimmedSubject = subject.trim();
    if (trimmedSubject.length > 150) {
      const msg = "Subject must be 150 characters or fewer";
      setFormError(msg);
      toast.error(msg);
      return;
    }

    const messageError = validateMessage(message);
    if (messageError) {
      setFormError(messageError);
      toast.error(messageError);
      return;
    }

    setSubmitting(true);
    try {
      await sendContactMessage({
        name: trimmedName,
        email: email.trim(),
        subject: trimmedSubject,
        message: message.trim(),
        website,
      });
      toast.success("Message sent successfully.");
      setSubmitted(true);
      setSubject("");
      setMessage("");
      setWebsite("");
    } catch (err) {
      const errMsg =
        err?.response?.status === 429
          ? "Too many messages sent. Please wait a moment and try again later."
          : getErrorMessage(err, "Failed to send message. Please try again.");
      setFormError(errMsg);
      toast.error(errMsg);
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div
        role="status"
        className="bg-green-50 border border-green-200 rounded-2xl p-6 space-y-4 text-center"
      >
        <h2 className="text-xl font-bold text-green-900">Message received</h2>
        <p className="text-sm text-green-800">
          Thank you for reaching out. Your message has been submitted.
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(false)}
          className="rounded-lg bg-purple-600 text-white px-5 py-2 text-sm font-medium hover:bg-purple-700 transition cursor-pointer"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {formError && (
        <div
          role="alert"
          className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
        >
          {formError}
        </div>
      )}

      {/* Honeypot field — must stay hidden and unfocusable */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="contact-website">Website</label>
        <input
          id="contact-website"
          name="website"
          type="text"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
        />
      </div>

      <div>
        <label
          htmlFor="contact-name"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Name
        </label>
        <input
          id="contact-name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Your full name"
          className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
        />
      </div>

      <div>
        <label
          htmlFor="contact-email"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Email
        </label>
        <input
          id="contact-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
        />
      </div>

      <div>
        <label
          htmlFor="contact-subject"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Subject <span className="text-gray-400 font-normal">(optional)</span>
        </label>
        <input
          id="contact-subject"
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="How can we help?"
          className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
        />
      </div>

      <div>
        <label
          htmlFor="contact-message"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Message
        </label>
        <textarea
          id="contact-message"
          rows={5}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Write your message (10–2000 characters)..."
          className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 resize-y"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full sm:w-auto rounded-xl bg-purple-600 text-white px-6 py-2.5 text-sm font-semibold shadow-sm hover:bg-purple-700 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {submitting ? "Sending..." : "Send Message"}
      </button>
    </form>
  );
}

export default function ContactPage() {
  const { user } = useAuth();
  const initialName = user
    ? [user.firstName, user.lastName].filter(Boolean).join(" ").trim()
    : "";
  const initialEmail = user?.email || "";

  const contactItems = [
    site.phone && { label: "Phone", value: site.phone },
    site.email && { label: "Email", value: site.email },
    site.address && { label: "Address", value: site.address },
    site.hours && { label: "Opening Hours", value: site.hours },
  ].filter(Boolean);

  return (
    <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div
        className={`grid grid-cols-1 gap-8 ${
          contactItems.length > 0 ? "lg:grid-cols-3" : ""
        }`}
      >
        <div
          className={`bg-white rounded-2xl shadow-md p-6 sm:p-8 space-y-6 ${
            contactItems.length > 0 ? "lg:col-span-2" : "max-w-2xl w-full mx-auto"
          }`}
        >
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Contact Us</h1>
            <p className="text-sm text-gray-600 mt-1">
              Send a message to the {site.name} team using the form below.
            </p>
          </div>

          <ContactForm
            key={user?._id || user?.email || "guest"}
            initialName={initialName}
            initialEmail={initialEmail}
          />
        </div>

        {contactItems.length > 0 && (
          <aside className="bg-white rounded-2xl shadow-md p-6 sm:p-8 space-y-4 h-fit">
            <h2 className="text-lg font-bold text-gray-900">Store Details</h2>
            <dl className="space-y-3 text-sm">
              {contactItems.map((item) => (
                <div key={item.label}>
                  <dt className="font-semibold text-gray-800">{item.label}</dt>
                  <dd className="text-gray-600 mt-0.5">{item.value}</dd>
                </div>
              ))}
            </dl>
          </aside>
        )}
      </div>
    </div>
  );
}
