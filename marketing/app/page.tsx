export default function HomePage() {
  return (
    <div className="home-page">
      <section className="hero">
        <h1>Professional Service You Can Trust</h1>
        <p>Get a free quote today. Contact us to get started.</p>
        <a href="/contact" className="cta-button">Get in Touch</a>
      </section>
      <section className="features">
        <div className="feature">
          <h3>Fast Response</h3>
          <p>We respond to all inquiries within 24 hours.</p>
        </div>
        <div className="feature">
          <h3>Quality Service</h3>
          <p>Professional, reliable, and affordable.</p>
        </div>
        <div className="feature">
          <h3>Free Estimates</h3>
          <p>No obligation quotes for all services.</p>
        </div>
      </section>
    </div>
  );
}