"use client";

import { useEffect, useState } from "react";
import { useData } from "@/lib/useData";
import DatasetPicker from "@/components/DatasetPicker";
import PlaceSearch from "@/components/PlaceSearch";
import Timeline from "@/components/Timeline";
import Legend from "@/components/Legend";
import MapView from "@/components/MapView";
import InfoButton from "@/components/InfoButton";
import ThemeToggle from "@/components/ThemeToggle";

export default function Home() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { geo, border, water, index, dataset, error } = useData(selectedId);
  const [step, setStep] = useState(0);
  // a city the search asked the map to zoom in on + select (n forces a re-fire
  // even when the same city is picked twice)
  const [focus, setFocus] = useState<{ key: string; n: number } | null>(null);

  // default to the first dataset once the registry loads
  useEffect(() => {
    if (!selectedId && index.length) setSelectedId(index[0].id);
  }, [index, selectedId]);

  // when a dataset loads, jump the slider to its most recent timestep
  useEffect(() => {
    if (dataset) setStep(dataset.timesteps.length - 1);
  }, [dataset]);

  return (
    <main dir="rtl">
      {geo ? (
        <MapView geo={geo} border={border} water={water} dataset={dataset} step={step} focus={focus} />
      ) : (
        !error && (
          <div className="center-msg">
            <div className="card glass">
              <div className="spinner" />
              טוען מפה…
            </div>
          </div>
        )
      )}

      {error && (
        <div className="center-msg error">
          <div className="card glass">שגיאה בטעינת הנתונים: {error}</div>
        </div>
      )}

      <header className="topbar glass">
        <div className="brand">
          <div className="mark">י</div>
          <div className="titles">
            <h1>
              {/* The wordmark hides on phones to make room in the actions
                  cluster; the "י" mark carries the identity there. Wrapped so
                  the ⓘ button beside it stays visible. */}
              <span className="wordmark">Israelytics</span>
              {dataset && <InfoButton dataset={dataset} />}
            </h1>
            {dataset?.descriptionHe && <p>{dataset.descriptionHe}</p>}
          </div>
        </div>
        <div className="topbar-actions">
          {geo && (
            <PlaceSearch
              geo={geo}
              onPick={(key) => setFocus((f) => ({ key, n: (f?.n ?? 0) + 1 }))}
            />
          )}
          {index.length > 0 && (
            <DatasetPicker index={index} selectedId={selectedId} onSelect={setSelectedId} />
          )}
          {/* A plain anchor, not next/link: the statements page is a static file
              in public/, not an App Router route, so client-side navigation to
              it would 404. */}
          <a className="nav-link" href="/hebrew-colors.html" title="משפטים" aria-label="משפטים">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 6h16M4 11h16M4 16h9" />
            </svg>
            <span>משפטים</span>
          </a>
          <ThemeToggle />
        </div>
      </header>

      {dataset && (
        <Timeline timesteps={dataset.timesteps} step={step} onStep={setStep} />
      )}

      {geo && dataset && <Legend dataset={dataset} />}
    </main>
  );
}
