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

const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

function App() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [sponsor, setSponsor] = useState<Sponsor | null>(null);
  const [minPrice, setMinPrice] = useState('');
  const [propertyType, setPropertyType] = useState('all');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function fetchProperties() {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams();

      if (minPrice) params.set('minPrice', minPrice);
      if (propertyType !== 'all') params.set('propertyType', propertyType);

      const query = params.toString();
      const response = await fetch(
        `${API_URL}/properties${query ? `?${query}` : ''}`
      );

      if (!response.ok) {
        throw new Error(`Unable to load properties (${response.status}).`);
      }

      const data: Property[] = await response.json();
      setProperties(data);
    } catch {
      setError('We could not load properties. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function fetchSponsor() {
    try {
      const response = await fetch(`${API_URL}/sponsors`);

      if (response.ok) {
        const data: Sponsor = await response.json();
        setSponsor(data);
      }
    } catch {
      setSponsor(null);
    }
  }

  useEffect(() => {
    void fetchProperties();
    void fetchSponsor();
  }, []);

  function applyFilters(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void fetchProperties();
  }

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

  return (
    <div className="app">
      <header className="site-header">
        <div className="container">
          <a className="brand" href="/" aria-label="Real Estate Platform home">
            Real Estate Platform
          </a>
          <nav aria-label="Main navigation">
            <a href="#properties">Properties</a>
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
          <form onSubmit={applyFilters}>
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

            <button className="primary-button" type="submit">
              Search Properties
            </button>
          </form>
        </section>

        {sponsor && (
          <aside
            id="sponsored"
            className="sponsor-card"
            aria-label="Sponsored Content"
          >
            <div className="sponsor-logo">
              <img src={sponsor.logoUrl} alt={sponsor.logoAlt} />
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
              >
                {sponsor.ctaText}
              </a>
            </div>
          </aside>
        )}

        <section id="properties" className="properties-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Explore available homes</p>
              <h2>Available Properties</h2>
            </div>
            <p>{properties.length} properties</p>
          </div>

          {loading && <p role="status">Loading properties...</p>}

          {error && (
            <div className="error-message" role="alert" aria-live="assertive">
              <p>{error}</p>
              <button
                className="primary-button"
                type="button"
                onClick={() => void fetchProperties()}
              >
                Retry Connection
              </button>
            </div>
          )}

          {!loading && !error && properties.length === 0 && (
            <p>No properties match your search.</p>
          )}

          <div className="property-grid">
            {!loading &&
              !error &&
              properties.map((property) => {
                const isFavorite = favorites.includes(property.id);
                const fullAddress = `${property.address.street}, ${property.address.city}, ${property.address.state} ${property.address.zipCode}`;

                return (
                  <article className="property-card" key={property.id}>
                    <div className="property-image">
                      <img
                        src={property.imageUrl}
                        alt={property.imageAlt}
                        onError={(event) => {
                          event.currentTarget.style.display = 'none';
                          const fallback =
                            event.currentTarget.nextElementSibling;
                          fallback?.classList.remove('visually-hidden');
                        }}
                      />
                      <span className="image-fallback visually-hidden">
                        Property image unavailable
                      </span>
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
                    </div>
                  </article>
                );
              })}
          </div>
        </section>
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