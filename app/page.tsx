"use client";

import { useEffect, useState } from "react";
import { useData } from "@/lib/useData";
import { isChartDataset } from "@/lib/types";
import type { MapDataset } from "@/lib/types";
import DatasetPicker from "@/components/DatasetPicker";
import Timeline from "@/components/Timeline";
import Legend from "@/components/Legend";
import MapView from "@/components/MapView";
import ChartView from "@/components/ChartView";
import InfoButton from "@/components/InfoButton";
import ThemeToggle from "@/components/ThemeToggle";

export default function Home() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { geo, border, index, dataset, error } = useData(selectedId);
  const [step, setStep] = useState(0);

  // default to the first dataset once the registry loads
  useEffect(() => {
    if (!selectedId && index.length) setSelectedId(index[0].id);
  }, [index, selectedId]);

  // when a dataset loads, jump the slider to its most recent timestep
  useEffect(() => {
    if (dataset && !isChartDataset(dataset)) setStep(dataset.timesteps.length - 1);
  }, [dataset]);

  const isChart = dataset != null && isChartDataset(dataset);
  const mapDataset = !isChart ? (dataset as MapDataset | null) : null;

  return (
    <main dir="rtl">
      {/* ── Map view ─────────────────────────────────────────── */}
      {!isChart && (
        <>
          {geo ? (
            <MapView geo={geo} border={border} dataset={mapDataset} step={step} />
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
          {mapDataset && (
            <Timeline timesteps={mapDataset.timesteps} step={step} onStep={setStep} />
          )}
          {geo && mapDataset && <Legend dataset={mapDataset} />}
        </>
      )}

      {/* ── Chart view ───────────────────────────────────────── */}
      {isChart && dataset && <ChartView dataset={dataset} />}

      {/* ── Shared error state ───────────────────────────────── */}
      {error && (
        <div className="center-msg error">
          <div className="card glass">שגיאה בטעינת הנתונים: {error}</div>
        </div>
      )}

      {/* ── Top bar (shared across both views) ───────────────── */}
      <header className="topbar glass">
        <div className="brand">
          <div className="mark">י</div>
          <div className="titles">
            <h1>
              Israelytics
              {dataset && <InfoButton dataset={dataset} />}
            </h1>
            {dataset?.descriptionHe && <p>{dataset.descriptionHe}</p>}
          </div>
        </div>
        <div className="topbar-actions">
          {index.length > 0 && (
            <DatasetPicker index={index} selectedId={selectedId} onSelect={setSelectedId} />
          )}
          <ThemeToggle />
        </div>
      </header>
    </main>
  );
}
