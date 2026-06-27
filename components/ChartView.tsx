"use client";

import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import type { ChartDataset } from "@/lib/types";

interface TooltipState {
  x: number;
  y: number;
  timestep: string;
}

export default function ChartView({ dataset }: { dataset: ChartDataset }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    const svgEl = svgRef.current;
    if (!container || !svgEl) return;

    function draw() {
      const W = container!.clientWidth;
      const H = container!.clientHeight;
      const M = { top: 24, right: 16, bottom: 52, left: W < 500 ? 44 : 72 };
      const iW = W - M.left - M.right;
      const iH = H - M.top - M.bottom;

      const barSeries = dataset.series.filter((s) => (s.style ?? "bar") === "bar");
      const lineSeries = dataset.series.filter((s) => s.style === "line");

      // x: one band per timestep, subdivided for grouped bars
      const x0 = d3
        .scaleBand()
        .domain(dataset.timesteps)
        .range([0, iW])
        .paddingOuter(0.15)
        .paddingInner(0.3);

      const x1 = d3
        .scaleBand()
        .domain(barSeries.map((s) => s.id))
        .range([0, x0.bandwidth()])
        .padding(0.1);

      const allVals = dataset.series.flatMap((s) =>
        dataset.timesteps.map((t) => s.data[t]).filter((v): v is number => v != null)
      );
      const maxVal = d3.max(allVals) ?? 1;

      const y = d3.scaleLinear().domain([0, maxVal]).range([iH, 0]).nice();

      const svg = d3.select(svgEl!);
      svg.selectAll("*").remove();
      svg.attr("width", W).attr("height", H);

      const root = svg.append("g").attr("transform", `translate(${M.left},${M.top})`);

      // Horizontal grid lines
      root
        .append("g")
        .selectAll("line")
        .data(y.ticks(5))
        .join("line")
        .attr("x1", 0)
        .attr("x2", iW)
        .attr("y1", (d) => y(d))
        .attr("y2", (d) => y(d))
        .attr("stroke", "var(--border)")
        .attr("stroke-dasharray", "4,3");

      // Grouped bars
      root
        .selectAll(".year-group")
        .data(dataset.timesteps)
        .join("g")
        .attr("class", "year-group")
        .attr("transform", (t) => `translate(${x0(t)},0)`)
        .selectAll("rect")
        .data((t) =>
          barSeries.map((s) => ({
            sid: s.id,
            color: s.color,
            value: s.data[t] ?? null,
          }))
        )
        .join("rect")
        .attr("x", (d) => x1(d.sid) ?? 0)
        .attr("y", (d) => (d.value != null ? y(d.value) : iH))
        .attr("width", x1.bandwidth())
        .attr("height", (d) => (d.value != null ? iH - y(d.value) : 0))
        .attr("fill", (d) => d.color)
        .attr("rx", 3)
        .attr("ry", 3);

      // Line series
      const lineGen = d3
        .line<{ t: string; v: number }>()
        .x((d) => (x0(d.t) ?? 0) + x0.bandwidth() / 2)
        .y((d) => y(d.v))
        .curve(d3.curveMonotoneX);

      lineSeries.forEach((s) => {
        const pts = dataset.timesteps
          .filter((t) => s.data[t] != null)
          .map((t) => ({ t, v: s.data[t] }));

        root
          .append("path")
          .datum(pts)
          .attr("fill", "none")
          .attr("stroke", s.color)
          .attr("stroke-width", 2.5)
          .attr("stroke-linecap", "round")
          .attr("stroke-linejoin", "round")
          .attr("stroke-dasharray", "7,4")
          .attr("d", lineGen);

        root
          .selectAll(null)
          .data(pts)
          .join("circle")
          .attr("cx", (d) => (x0(d.t) ?? 0) + x0.bandwidth() / 2)
          .attr("cy", (d) => y(d.v))
          .attr("r", 4.5)
          .attr("fill", s.color)
          .attr("stroke", "var(--surface-solid)")
          .attr("stroke-width", 2);
      });

      // X axis — thin down ticks on narrow screens so labels don't overlap
      const maxLabelCount = Math.max(2, Math.floor(iW / 42));
      const tickStep = Math.ceil(dataset.timesteps.length / maxLabelCount);
      const tickValues = dataset.timesteps.filter((_, i) => i % tickStep === 0);

      root
        .append("g")
        .attr("transform", `translate(0,${iH})`)
        .call(d3.axisBottom(x0).tickSize(4).tickValues(tickValues))
        .call((ax) => {
          ax.select(".domain").attr("stroke", "var(--border-strong)");
          ax.selectAll(".tick line").attr("stroke", "var(--border)");
          ax.selectAll<SVGTextElement, unknown>("text")
            .attr("fill", "var(--muted)")
            .attr("font-size", "13px")
            .attr("dy", "1.4em");
        });

      // Y axis
      root
        .append("g")
        .call(
          d3.axisLeft(y).ticks(5).tickFormat((d) => {
            const n = d as number;
            if (n >= 1000) return `${n / 1000}K`;
            return String(n);
          })
        )
        .call((ax) => {
          ax.select(".domain").remove();
          ax.selectAll(".tick line").remove();
          ax.selectAll<SVGTextElement, unknown>("text")
            .attr("fill", "var(--muted)")
            .attr("font-size", "12px");
        });

      // Invisible hover bands per year
      const hostRect = container!.getBoundingClientRect();
      root
        .selectAll(".hover-band")
        .data(dataset.timesteps)
        .join("rect")
        .attr("class", "hover-band")
        .attr("x", (t) => x0(t) ?? 0)
        .attr("y", 0)
        .attr("width", x0.bandwidth())
        .attr("height", iH)
        .attr("fill", "transparent")
        .on("mouseenter", function (event: MouseEvent, t: string) {
          const rect = (this as SVGRectElement).getBoundingClientRect();
          setTooltip({
            x: rect.left + rect.width / 2 - hostRect.left,
            y: rect.top - hostRect.top - 8,
            timestep: t,
          });
        })
        .on("mouseleave", () => setTooltip(null));
    }

    draw();

    const ro = new ResizeObserver(draw);
    ro.observe(container);
    return () => ro.disconnect();
  }, [dataset]);

  const tooltipRows =
    tooltip != null
      ? dataset.series.flatMap((s) => {
          const val = s.data[tooltip.timestep];
          return val != null ? [{ ...s, val }] : [];
        })
      : null;

  return (
    <div className="chart-stage">
      <div className="chart-card glass" ref={containerRef}>
        <svg ref={svgRef} style={{ display: "block", width: "100%", height: "100%" }} />
        {tooltip && tooltipRows && (
          <div
            className="chart-tooltip glass"
            style={{
              left: tooltip.x,
              top: tooltip.y,
              transform: "translate(-50%, -100%)",
            }}
          >
            <div className="ctt-head">{tooltip.timestep}</div>
            {tooltipRows.map((s) => (
              <div key={s.id} className="ctt-row">
                <span className="ctt-dot" style={{ background: s.color }} />
                <span className="ctt-label">{s.labelHe}</span>
                <span className="ctt-val">{s.val.toLocaleString("he-IL")}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="chart-legend glass">
        {dataset.series.map((s) => (
          <div key={s.id} className="legend-item">
            <span
              className="legend-swatch"
              style={{
                background: s.color,
                borderRadius: s.style === "line" ? 0 : 3,
                height: s.style === "line" ? 3 : 12,
                width: s.style === "line" ? 24 : 20,
              }}
            />
            <span className="legend-label">{s.labelHe}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
