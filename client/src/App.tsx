import { useEffect, useState } from 'react';
import './App.css';

type Property = {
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
};

type Sponsor = {
  id: string;
  businessName: string;
  headline: string;
  ctaText: string;
  targetUrl: string;
  logoUrl: string;
  logoAlt: string;
};

const API_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const packages = [
  {
    name: 'Header Showcase Sponsor',
    price: '$350–$650/month',
    audience: 'Mortgage lenders and insurance providers',
    description: 'Exclusive sponsor placement by ZIP code or county.',
  },
  {
    name: 'Property Detail Sponsor',
    price: '$200–$400/month',
    audience: 'Mortgage lenders and service providers',
    description: 'Exclusive promotional placement on property detail pages.',
  },
  {
    name: 'Newsletter Promotion',
    price: '$150 per campaign',
    audience: 'Sponsors and local businesses',
    description: 'Promote your business in our property newsletter.',
  },
  {
    name: 'Featured Property',
    price: '$75–$120/month',
    audience: 'Real estate agents',
    description: 'Give your property listing additional visibility.',
  },
  {
    name: 'Agent Profile',
    price: '$150/month',
    audience: 'Real estate agents',
    description: 'Showcase your profile and provide direct contact information.',
  },
];

const fallbackImage =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='800' height='450' viewBox='0 0 800 450'%3E%3Crect fill='%23e2e8f0' width='800' height='450'/%3E%3Ctext fill='%23475569' font-family='sans-serif' font-size='24' x='50%25' y='50%25' text-anchor='middle' dominant-baseline='middle'%3EProperty Photo Unavailable%3C/text%3E%3C/svg%3E";

function App() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [sponsor, setSponsor] = useState<Sponsor | null>(null);

  const [search, setSearch] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [propertyType, setPropertyType] = useState('all');
  const [favorites, setFavorites] = useState<string[]>([]);

  const [selectedProperty, setSelectedProperty] = useState<Property | null>(
    null
  );
  const [sponsorClicks, setSponsorClicks] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [inquiryName, setInquiryName] = useState('');
  const [inquiryEmail, setInquiryEmail] = useState('');
  const [inquiryMessage, setInquiryMessage] = useState('');
  const [inquiryStatus, setInquiryStatus] = useState('');
  const [submittingInquiry, setSubmittingInquiry] = useState(false);

  async function fetchProperties() {
    try {
      const response = await fetch(`${API_URL}/properties`);

      if (!response.ok) {
        throw new Error(`Unable to load properties (${response.status}).`);
      }

      const data: Property[] = await response.json();
      setProperties(data);
      setError('');
    } catch {
      setError(
        'We could not load properties. Please try again. The database may be temporarily offline.'
      );
    } finally {
      setLoading(false);
    }
  }

  function retryFetchProperties() {
    setLoading(true);
    setError('');
    void fetchProperties();
  }

  useEffect(() => {
    let cancelled = false;

    async function loadProperties() {
      try {
        const response = await fetch(`${API_URL}/properties`);

        if (!response.ok) {
          throw new Error(`Unable to load properties (${response.status}).`);
        }

        const data: Property[] = await response.json();

        if (!cancelled) {
          setProperties(data);
          setError('');
        }
      } catch {
        if (!cancelled) {
          setError(
            'We could not load properties. Please try again. The database may be temporarily offline.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    async function loadSponsor() {
      try {
        const response = await fetch(`${API_URL}/sponsors`);

        if (!response.ok) return;

        const data: Sponsor = await response.json();

        if (cancelled) return;

        setSponsor(data);

        const clicksResponse = await fetch(
          `${API_URL}/sponsors/${data.id}/clicks`
        );

        if (clicksResponse.ok) {
          const clicksData = await clicksResponse.json();

          if (!cancelled) {
            setSponsorClicks(clicksData.totalClicks);
          }
        }
      } catch {
        if (!cancelled) {
          setSponsor(null);
        }
      }
    }

    void loadProperties();
    void loadSponsor();

    return () => {
      cancelled = true;
    };
  }, []);

  function toggleFavorite(id: string) {
    setFavorites((current) =>
      current.includes(id)
        ? current.filter((favorite) => favorite !== id)
        : [...current, id]
    );
  }

  function formatPrice(price: number) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(price);
  }

  async function handleSponsorClick() {
    if (!sponsor) return;

    try {
      const response = await fetch(
        `${API_URL}/sponsors/${sponsor.id}/click`,
        { method: 'POST' }
      );

      if (!response.ok) {
        throw new Error('Unable to record sponsor click.');
      }

      setSponsorClicks((count) => count + 1);
    } catch (err) {
      console.error('Sponsor click could not be recorded:', err);
    }
  }

  async function handleInquirySubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!selectedProperty) return;

    setInquiryStatus('');

    if (
      !inquiryName.trim() ||
      !inquiryEmail.trim() ||
      !inquiryMessage.trim()
    ) {
      setInquiryStatus('Please complete all fields.');
      return;
    }

    setSubmittingInquiry(true);

    try {
      const response = await fetch(`${API_URL}/inquiries`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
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
        throw new Error(data.error || 'Unable to submit inquiry.');
      }

      setInquiryStatus('Your inquiry was submitted successfully.');
      setInquiryName('');
      setInquiryEmail('');
      setInquiryMessage('');
    } catch (err) {
      setInquiryStatus(
        err instanceof Error ? err.message : 'Unable to submit inquiry.'
      );
    } finally {
      setSubmittingInquiry(false);
    }
  }

  const filteredProperties = properties.filter((property) => {
    const searchText =
      `${property.title} ${property.address.street} ${property.address.city} ${property.address.state}`.toLowerCase();

    const matchesSearch = searchText.includes(search.toLowerCase());
    const matchesType =
      propertyType === 'all' || property.propertyType === propertyType;
    const matchesMinPrice =
      !minPrice || Number(property.price) >= Number(minPrice);

    return matchesSearch && matchesType && matchesMinPrice;
  });

  return (
    <div className="app">
      <header className="site-header">
        <div className="container">
          <a className="brand" href="/" aria-label="Real Estate Platform home">
            Real Estate Platform
          </a>

          <nav aria-label="Main navigation">
            <a href="#properties">Properties</a>
            <a href="#packages">Advertising</a>
            <a href="#sponsored">Sponsored</a>
          </nav>
        </div>
      </header>

      <main className="container">
        <section className="intro" aria-labelledby="page-title">
          <p className="eyebrow">Find your next home</p>
          <h1 id="page-title">Featured Real Estate</h1>
          <p>Explore properties and find a place that feels like home.</p>
        </section>

        <section className="filters" aria-label="Property search">
          <form onSubmit={(event) => event.preventDefault()}>
            <div className="filter-field">
              <label htmlFor="search">Search Properties</label>
              <input
                id="search"
                type="search"
                placeholder="Search city or property..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <div className="filter-field">
              <label htmlFor="min-price">Min Price</label>
              <input
                id="min-price"
                type="number"
                min="0"
                placeholder="Enter minimum price"
                value={minPrice}
                onChange={(event) => setMinPrice(event.target.value)}
              />
            </div>

            <div className="filter-field">
              <label htmlFor="property-type">Property Type</label>
              <select
                id="property-type"
                value={propertyType}
                onChange={(event) => setPropertyType(event.target.value)}
              >
                <option value="all">All types</option>
                <option value="single-family">Single-family</option>
                <option value="condo">Condo</option>
                <option value="townhouse">Townhouse</option>
              </select>
            </div>
          </form>
        </section>

        {sponsor && (
          <aside
            id="sponsored"
            className="sponsor-card"
            aria-label="Sponsored Content"
          >
            <div className="sponsor-logo">
              <img
                src={sponsor.logoUrl}
                alt={sponsor.logoAlt}
                onError={(event) => {
                  event.currentTarget.style.display = 'none';
                }}
              />
            </div>

            <div className="sponsor-copy">
              <p className="sponsored-label">Sponsored</p>
              <h2>{sponsor.businessName}</h2>
              <p>{sponsor.headline}</p>
              <a
                className="sponsor-link"
                href={sponsor.targetUrl}
                aria-label={`${sponsor.ctaText} from ${sponsor.businessName}`}
                target="_blank"
                rel="noreferrer"
                onClick={() => void handleSponsorClick()}
              >
                {sponsor.ctaText}
              </a>
              <p>Total recorded sponsor clicks: {sponsorClicks}</p>
            </div>
          </aside>
        )}

        <section id="packages" className="properties-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Grow your business</p>
              <h2>Advertising Packages</h2>
            </div>
          </div>

          <p>Promote your business or property with our advertising options.</p>

          <div className="property-grid">
            {packages.map((item) => (
              <article className="property-card" key={item.name}>
                <div className="property-content">
                  <h3>{item.name}</h3>
                  <p className="property-price">{item.price}</p>
                  <p>
                    <strong>{item.audience}</strong>
                  </p>
                  <p>{item.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="properties" className="properties-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Explore available homes</p>
              <h2>Available Properties</h2>
            </div>
            <p>{filteredProperties.length} properties</p>
          </div>

          {loading && <p role="status">Loading properties...</p>}

          {error && (
            <div className="error-message" role="alert" aria-live="assertive">
              <p>{error}</p>
              <button
                className="primary-button"
                type="button"
                onClick={retryFetchProperties}
              >
                Retry Connection
              </button>
            </div>
          )}

          {!loading && !error && filteredProperties.length === 0 && (
            <p>No properties match your search.</p>
          )}

          <div className="property-grid">
            {!loading &&
              !error &&
              filteredProperties.map((property) => {
                const isFavorite = favorites.includes(property.id);
                const fullAddress = `${property.address.street}, ${property.address.city}, ${property.address.state} ${property.address.zipCode}`;

                return (
                  <article className="property-card" key={property.id}>
                    <div className="property-image">
                      <img
                        src={property.imageUrl}
                        alt={property.imageAlt}
                        onError={(event) => {
                          event.currentTarget.onerror = null;
                          event.currentTarget.src = fallbackImage;
                        }}
                      />
                    </div>

                    <div className="property-content">
                      <div className="property-topline">
                        <p className="property-type">
                          {property.propertyType.replace('-', ' ')}
                        </p>

                        <button
                          className="favorite-button"
                          type="button"
                          aria-label={`${isFavorite ? 'Remove' : 'Save'} ${property.address.street} ${isFavorite ? 'from' : 'to'} favorites`}
                          aria-pressed={isFavorite}
                          onClick={() => toggleFavorite(property.id)}
                        >
                          {isFavorite ? 'Saved' : 'Save'}
                        </button>
                      </div>

                      <p className="property-price">
                        {formatPrice(Number(property.price))}
                      </p>

                      <h3>{property.title}</h3>
                      <p className="property-address">{fullAddress}</p>

                      <ul
                        className="property-facts"
                        aria-label={`${property.title} property details`}
                      >
                        <li>{property.bedrooms} beds</li>
                        <li>{property.bathrooms} baths</li>
                        <li>{property.squareFeet.toLocaleString()} sqft</li>
                      </ul>

                      <button
                        className="primary-button"
                        type="button"
                        onClick={() => {
                          setSelectedProperty(property);
                          setInquiryStatus('');
                        }}
                      >
                        Contact Agent
                      </button>
                    </div>
                  </article>
                );
              })}
          </div>
        </section>

        {selectedProperty && (
          <section
            className="properties-section"
            aria-labelledby="inquiry-title"
          >
            <h2 id="inquiry-title">Property Inquiry</h2>
            <p>Send an inquiry about {selectedProperty.title}.</p>

            <form onSubmit={handleInquirySubmit}>
              <div className="filter-field">
                <label htmlFor="inquiry-name">Your Name</label>
                <input
                  id="inquiry-name"
                  value={inquiryName}
                  onChange={(event) => setInquiryName(event.target.value)}
                  required
                />
              </div>

              <div className="filter-field">
                <label htmlFor="inquiry-email">Your Email</label>
                <input
                  id="inquiry-email"
                  type="email"
                  value={inquiryEmail}
                  onChange={(event) => setInquiryEmail(event.target.value)}
                  required
                />
              </div>

              <div className="filter-field">
                <label htmlFor="inquiry-message">Your Message</label>
                <textarea
                  id="inquiry-message"
                  value={inquiryMessage}
                  onChange={(event) => setInquiryMessage(event.target.value)}
                  rows={4}
                  required
                />
              </div>

              <button
                className="primary-button"
                type="submit"
                disabled={submittingInquiry}
              >
                {submittingInquiry ? 'Submitting...' : 'Submit Inquiry'}
              </button>

              <button
                className="favorite-button"
                type="button"
                onClick={() => setSelectedProperty(null)}
              >
                Close
              </button>

              {inquiryStatus && <p role="status">{inquiryStatus}</p>}
            </form>
          </section>
        )}
      </main>

      <footer className="site-footer">
        <div className="container">
          <p>Real Estate Platform</p>
        </div>
      </footer>
    </div>
  );
}

export default App;