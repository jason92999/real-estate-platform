
import { useEffect, useState } from "react";

interface Property {
  id: string;
  title: string;
  price: number;
  bedrooms: number;
  bathrooms: number;
  squareFeet: number;
  imageUrl: string;
  imageAlt: string;
  propertyType: string;
  address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
  };
}

interface Sponsor {
  id: string;
  businessName: string;
  headline: string;
  ctaText: string;
  targetUrl: string;
  logoUrl: string;
  logoAlt: string;
}

const packages = [
  {
    name: "Header Showcase Sponsor",
    price: "$350–$650/month",
    audience: "Mortgage lenders and insurance providers",
    description: "Exclusive sponsor placement by ZIP code or county.",
  },
  {
    name: "Property Detail Sponsor",
    price: "$200–$400/month",
    audience: "Mortgage lenders and service providers",
    description: "Exclusive promotional placement on property detail pages.",
  },
  {
    name: "Newsletter Promotion",
    price: "$150 per campaign",
    audience: "Sponsors and local businesses",
    description: "Promote your business in our property newsletter.",
  },
  {
    name: "Featured Property",
    price: "$75–$120/month",
    audience: "Real estate agents",
    description: "Give your property listing additional visibility.",
  },
  {
    name: "Agent Profile",
    price: "$150/month",
    audience: "Real estate agents",
    description: "Showcase your profile and provide direct contact information.",
  },
];

function App() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [sponsor, setSponsor] = useState<Sponsor | null>(null);
  const [search, setSearch] = useState("");
  const [propertyType, setPropertyType] = useState("all");
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [sponsorClicks, setSponsorClicks] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [inquiryName, setInquiryName] = useState("");
  const [inquiryEmail, setInquiryEmail] = useState("");
  const [inquiryMessage, setInquiryMessage] = useState("");
  const [inquiryStatus, setInquiryStatus] = useState("");
  const [submittingInquiry, setSubmittingInquiry] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [propertyResponse, sponsorResponse] = await Promise.all([
          fetch("http://localhost:5000/api/properties"),
          fetch("http://localhost:5000/api/sponsors"),
        ]);

        if (!propertyResponse.ok) {
          throw new Error("Unable to load properties.");
        }

        setProperties(await propertyResponse.json());

        if (sponsorResponse.ok) {
          const sponsorData = await sponsorResponse.json();
          setSponsor(sponsorData);

          const clicksResponse = await fetch(
            `http://localhost:5000/api/sponsors/${sponsorData.id}/clicks`
          );

          if (clicksResponse.ok) {
            const clicksData = await clicksResponse.json();
            setSponsorClicks(clicksData.totalClicks);
          }
        }
      } catch (err) {
        setError("Unable to connect to the server. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  const handleSponsorClick = async () => {
    if (!sponsor) return;

    try {
      const response = await fetch(
        `http://localhost:5000/api/sponsors/${sponsor.id}/click`,
        { method: "POST" }
      );

      if (!response.ok) {
        throw new Error("Unable to record sponsor click.");
      }

      setSponsorClicks((count) => count + 1);
    } catch (err) {
      console.error("Sponsor click could not be recorded:", err);
    }
  };

  const handleInquirySubmit = async () => {
    if (!selectedProperty) return;

    setInquiryStatus("");

    if (
      !inquiryName.trim() ||
      !inquiryEmail.trim() ||
      !inquiryMessage.trim()
    ) {
      setInquiryStatus("Please complete all fields.");
      return;
    }

    setSubmittingInquiry(true);

    try {
      const response = await fetch("http://localhost:5000/api/inquiries", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          propertyId: selectedProperty.id,
          name: inquiryName,
          email: inquiryEmail,
          message: inquiryMessage,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to submit inquiry.");
      }

      setInquiryStatus("Your inquiry was submitted successfully.");
      setInquiryName("");
      setInquiryEmail("");
      setInquiryMessage("");
    } catch (err) {
      setInquiryStatus(
        err instanceof Error ? err.message : "Unable to submit inquiry."
      );
    } finally {
      setSubmittingInquiry(false);
    }
  };

  const filteredProperties = properties.filter((property) => {
    const searchText = `${property.title} ${property.address.city} ${property.address.state}`
      .toLowerCase();

    const matchesSearch = searchText.includes(search.toLowerCase());
    const matchesType =
      propertyType === "all" || property.propertyType === propertyType;

    return matchesSearch && matchesType;
  });

  const buttonStyle = {
    background: "#1d4ed8",
    color: "white",
    border: "none",
    padding: "10px 16px",
    borderRadius: "5px",
    cursor: "pointer",
  };

  return (
    <div
      style={{
        fontFamily: "Arial, sans-serif",
        color: "#222",
        maxWidth: "1100px",
        margin: "0 auto",
        padding: "20px",
      }}
    >
      <header>
        <h2>Real Estate Platform</h2>
        <p>Find Your Next Home</p>
      </header>

      <hr />

      <h1>Find a Property</h1>
      <p>Search available properties in your area.</p>

      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
        <input
          placeholder="Search city or property..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ padding: "12px" }}
        />

        <select
          value={propertyType}
          onChange={(e) => setPropertyType(e.target.value)}
          style={{ padding: "12px" }}
        >
          <option value="all">All Property Types</option>
          <option value="single-family">Single Family</option>
          <option value="condo">Condo</option>
          <option value="townhouse">Townhouse</option>
        </select>
      </div>

      {sponsor && (
        <section
          style={{
            background: "#eff6ff",
            border: "1px solid #bfdbfe",
            padding: "20px",
            marginTop: "25px",
            borderRadius: "8px",
          }}
        >
          <p style={{ color: "#1d4ed8", fontSize: "12px" }}>
            <strong>SPONSORED PARTNER</strong>
          </p>

          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <img
              src={sponsor.logoUrl}
              alt={sponsor.logoAlt}
              style={{ width: "55px", height: "55px", objectFit: "contain" }}
            />
            <h2>{sponsor.businessName}</h2>
          </div>

          <p>{sponsor.headline}</p>

          <a
            href={sponsor.targetUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleSponsorClick}
            style={{
              ...buttonStyle,
              display: "inline-block",
              textDecoration: "none",
            }}
          >
            {sponsor.ctaText}
          </a>
        </section>
      )}

      <section style={{ marginTop: "35px" }}>
        <h2>Advertising Packages</h2>
        <p>Promote your business or property with our advertising options.</p>

        <div style={{ display: "flex", gap: "15px", flexWrap: "wrap" }}>
          {packages.map((item) => (
            <div
              key={item.name}
              style={{
                border: "1px solid #ddd",
                borderRadius: "8px",
                padding: "18px",
                flex: "1 1 250px",
              }}
            >
              <h3>{item.name}</h3>
              <h3 style={{ color: "#1d4ed8" }}>{item.price}</h3>
              <p><strong>{item.audience}</strong></p>
              <p>{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      <h2>Available Properties</h2>

      {loading && <p>Loading properties...</p>}
      {error && <p>{error}</p>}

      {!loading && !error && (
        <div style={{ display: "flex", gap: "20px", flexWrap: "wrap" }}>
          {filteredProperties.map((property) => (
            <div
              key={property.id}
              style={{
                border: "1px solid #ddd",
                borderRadius: "8px",
                padding: "20px",
                flex: "1 1 250px",
              }}
            >
              <img
                src={property.imageUrl}
                alt={property.imageAlt}
                style={{
                  width: "100%",
                  height: "180px",
                  objectFit: "cover",
                  borderRadius: "6px",
                }}
              />

              <h3>{property.title}</h3>
              <p>
                {property.address.street}, {property.address.city},{" "}
                {property.address.state} {property.address.zipCode}
              </p>
              <p>
                {property.bedrooms} beds · {property.bathrooms} baths ·{" "}
                {property.squareFeet.toLocaleString()} sq ft
              </p>
              <p style={{ textTransform: "capitalize" }}>
                {property.propertyType.replace("-", " ")}
              </p>
              <h3>${property.price.toLocaleString()}</h3>

              <button
                style={buttonStyle}
                onClick={() => {
                  setSelectedProperty(property);
                  setInquiryStatus("");
                }}
              >
                Contact Agent
              </button>
            </div>
          ))}
        </div>
      )}

      {!loading && !error && filteredProperties.length === 0 && (
        <p>No properties found.</p>
      )}

      {selectedProperty && (
        <section
          style={{
            marginTop: "25px",
            padding: "20px",
            border: "1px solid #ddd",
            borderRadius: "8px",
          }}
        >
          <h3>Property Inquiry</h3>
          <p>Send an inquiry about {selectedProperty.title}.</p>

          <input
            placeholder="Your name"
            value={inquiryName}
            onChange={(e) => setInquiryName(e.target.value)}
            style={{ padding: "10px", width: "100%", maxWidth: "400px" }}
          />
          <br /><br />

          <input
            type="email"
            placeholder="Your email"
            value={inquiryEmail}
            onChange={(e) => setInquiryEmail(e.target.value)}
            style={{ padding: "10px", width: "100%", maxWidth: "400px" }}
          />
          <br /><br />

          <textarea
            placeholder="Your message"
            value={inquiryMessage}
            onChange={(e) => setInquiryMessage(e.target.value)}
            rows={4}
            style={{ padding: "10px", width: "100%", maxWidth: "400px" }}
          />
          <br /><br />

          <button
            style={{
              ...buttonStyle,
              opacity: submittingInquiry ? 0.6 : 1,
            }}
            onClick={handleInquirySubmit}
            disabled={submittingInquiry}
          >
            {submittingInquiry ? "Submitting..." : "Submit Inquiry"}
          </button>

          <button
            style={{ ...buttonStyle, marginLeft: "10px", background: "#666" }}
            onClick={() => setSelectedProperty(null)}
          >
            Close
          </button>

          {inquiryStatus && (
            <p style={{ marginTop: "15px" }}>{inquiryStatus}</p>
          )}
        </section>
      )}

      <section
        style={{
          marginTop: "30px",
          padding: "15px",
          background: "#f3f4f6",
          borderRadius: "8px",
        }}
      >
        <h3>Sponsor Activity</h3>
        <p>Total recorded sponsor clicks: {sponsorClicks}</p>
      </section>
    </div>
  );
}

export default App;

