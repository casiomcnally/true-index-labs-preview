import { ContactForm } from "@/components/ContactForm";
import { EMAIL } from "@/lib/copy";

export default function ContactPage() {
  return (
    <section className="section">
      <div className="shell cards-2">
        <div>
          <div className="kicker">Contact and inquiry</div>
          <h1 style={{ fontSize: "clamp(2.4rem, 6vw, 4.4rem)" }}>Start a project.</h1>
          <p className="lede">Write to <a href={`mailto:${EMAIL}`}>{EMAIL}</a>. Tell us whether you want to update existing pages or build something new.</p>
        </div>
        <ContactForm />
      </div>
    </section>
  );
}
