"use client";

import React from "react";
import { toPersianDigits } from "@/lib/rooyesh-data";

interface SkillRadarChartProps {
  commScore: number;
  timeScore: number;
  eqScore: number;
  initialCommScore?: number;
  initialTimeScore?: number;
  initialEqScore?: number;
  onSelectSkill?: (slug: "communication" | "time-focus" | "emotional-intelligence") => void;
}

export function SkillRadarChart({
  commScore,
  timeScore,
  eqScore,
  initialCommScore = 50,
  initialTimeScore = 45,
  initialEqScore = 60,
  onSelectSkill,
}: SkillRadarChartProps) {
  const cx = 180;
  const cy = 152;
  const maxR = 96;

  // Angles for 3 vertices:
  // Top (-90 deg): ارتباط مؤثر
  // Bottom Right (30 deg): هوش هیجانی پایه
  // Bottom Left (150 deg): مدیریت زمان و تمرکز
  const angles = [
    (-90 * Math.PI) / 180,
    (150 * Math.PI) / 180,
    (30 * Math.PI) / 180,
  ];

  const getPoint = (angle: number, value: number) => {
    const r = (Math.min(100, Math.max(10, value)) / 100) * maxR;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const rings = [25, 50, 75, 100];

  const currentPoints = [
    getPoint(angles[0], commScore),
    getPoint(angles[1], timeScore),
    getPoint(angles[2], eqScore),
  ];

  const initialPoints = [
    getPoint(angles[0], initialCommScore),
    getPoint(angles[1], initialTimeScore),
    getPoint(angles[2], initialEqScore),
  ];

  const currentPolygon = currentPoints.map((p) => `${p.x},${p.y}`).join(" ");
  const initialPolygon = initialPoints.map((p) => `${p.x},${p.y}`).join(" ");

  const outerVertices = angles.map((a) => getPoint(a, 100));

  const commDelta = Math.max(0, commScore - initialCommScore);
  const timeDelta = Math.max(0, timeScore - initialTimeScore);
  const eqDelta = Math.max(0, eqScore - initialEqScore);

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full max-w-[360px]">
        <svg
          viewBox="0 0 360 285"
          className="h-auto w-full overflow-visible select-none"
          role="img"
          aria-label="نمودار راداری مهارت‌های نرم"
        >
          <defs>
            <radialGradient id="radarEmeraldFill" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#146C54" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#146C54" stopOpacity="0.14" />
            </radialGradient>
          </defs>

          {/* Concentric Triangular Grid */}
          {rings.map((level) => {
            const pts = angles
              .map((a) => {
                const p = getPoint(a, level);
                return `${p.x},${p.y}`;
              })
              .join(" ");
            return (
              <polygon
                key={level}
                points={pts}
                fill={level === 100 ? "#FAF8F5" : "none"}
                stroke={level === 100 ? "#CBD5CF" : "#E4E0D5"}
                strokeWidth={level === 100 ? "1.5" : "1"}
                strokeDasharray={level === 100 ? undefined : "3 3"}
              />
            );
          })}

          {/* Axis Spoke Lines */}
          {outerVertices.map((v, idx) => (
            <line
              key={idx}
              x1={cx}
              y1={cy}
              x2={v.x}
              y2={v.y}
              stroke="#DCE2DE"
              strokeWidth="1.2"
            />
          ))}

          {/* Ring Labels */}
          {[50, 100].map((lvl) => {
            const p = getPoint(angles[0], lvl);
            return (
              <text
                key={lvl}
                x={cx + 12}
                y={p.y + 4}
                fontSize="9"
                fill="#788680"
                fontWeight="500"
              >
                {toPersianDigits(lvl)}
              </text>
            );
          })}

          {/* Initial Assessment Baseline Polygon */}
          <polygon
            points={initialPolygon}
            fill="rgba(148, 163, 184, 0.10)"
            stroke="#94A3B8"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />

          {/* Current Skill Polygon */}
          <polygon
            points={currentPolygon}
            fill="url(#radarEmeraldFill)"
            stroke="#146C54"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />

          {/* Vertex Dots */}
          <circle
            cx={currentPoints[0].x}
            cy={currentPoints[0].y}
            r="6"
            fill="#2563EB"
            stroke="#FFFFFF"
            strokeWidth="2.2"
          />
          <circle
            cx={currentPoints[1].x}
            cy={currentPoints[1].y}
            r="6"
            fill="#D97736"
            stroke="#FFFFFF"
            strokeWidth="2.2"
          />
          <circle
            cx={currentPoints[2].x}
            cy={currentPoints[2].y}
            r="6"
            fill="#146C54"
            stroke="#FFFFFF"
            strokeWidth="2.2"
          />

          {/* Top Label: ارتباط مؤثر */}
          <g
            className="cursor-pointer"
            onClick={() => onSelectSkill?.("communication")}
          >
            <rect
              x={cx - 64}
              y={8}
              width="128"
              height="36"
              rx="10"
              fill="#EFF6FF"
              stroke="#BFDBFE"
              strokeWidth="1"
            />
            <text
              x={cx}
              y={23}
              textAnchor="middle"
              fontSize="11.5"
              fontWeight="700"
              fill="#1E40AF"
            >
              ارتباط مؤثر
            </text>
            <text
              x={cx}
              y={38}
              textAnchor="middle"
              fontSize="11"
              fontWeight="800"
              fill="#2563EB"
            >
              {toPersianDigits(commScore)} از ۱۰۰{" "}
              {commDelta > 0 ? `(+${toPersianDigits(commDelta)})` : ""}
            </text>
          </g>

          {/* Bottom-Left Label: مدیریت زمان و تمرکز */}
          <g
            className="cursor-pointer"
            onClick={() => onSelectSkill?.("time-focus")}
          >
            <rect
              x={10}
              y={222}
              width="138"
              height="40"
              rx="10"
              fill="#FFF7ED"
              stroke="#FED7AA"
              strokeWidth="1"
            />
            <text
              x={79}
              y={239}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#9A3412"
            >
              مدیریت زمان و تمرکز
            </text>
            <text
              x={79}
              y={254}
              textAnchor="middle"
              fontSize="11"
              fontWeight="800"
              fill="#D97736"
            >
              {toPersianDigits(timeScore)} از ۱۰۰{" "}
              {timeDelta > 0 ? `(+${toPersianDigits(timeDelta)})` : ""}
            </text>
          </g>

          {/* Bottom-Right Label: هوش هیجانی پایه */}
          <g
            className="cursor-pointer"
            onClick={() => onSelectSkill?.("emotional-intelligence")}
          >
            <rect
              x={212}
              y={222}
              width="138"
              height="40"
              rx="10"
              fill="#ECFDF5"
              stroke="#A7F3D0"
              strokeWidth="1"
            />
            <text
              x={281}
              y={239}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill="#065F46"
            >
              هوش هیجانی پایه
            </text>
            <text
              x={281}
              y={254}
              textAnchor="middle"
              fontSize="11"
              fontWeight="800"
              fill="#146C54"
            >
              {toPersianDigits(eqScore)} از ۱۰۰{" "}
              {eqDelta > 0 ? `(+${toPersianDigits(eqDelta)})` : ""}
            </text>
          </g>
        </svg>
      </div>

      {/* Legend */}
      <div className="mt-2 flex flex-wrap items-center justify-center gap-4 text-xs text-[#52605B]">
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-sm border border-[#146C54] bg-[#146C54]/25" />
          <span className="font-medium text-[#18221F]">سطح فعلی شما (با تمرین‌ها)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-sm border border-dashed border-slate-400 bg-slate-200/50" />
          <span>نقطه شروع (آزمون اولیه)</span>
        </div>
      </div>
    </div>
  );
}
