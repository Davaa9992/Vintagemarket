import { cx } from "@/lib/format";
import type { Grade } from "@/lib/types";

/** Нөхцлийн зэрэглэл (A–D)-ийг 5 одоор илэрхийлнэ. Хадгалагдах өгөгдөл A–D хэвээр. */
export const GRADE_STARS: Record<Grade, number> = { A: 5, B: 4, C: 3, D: 2 };

/**
 * Нөхцлийг одоор харуулна.
 * label: "Нөхцөл" / "Condition", word: "Эдэлгээтэй" гэх мэт (дэлгэц уншигчид зориулав).
 */
export function StarRating({ grade, label, word, size = 14, className }: { grade: Grade; label: string; word: string; size?: number; className?: string }) {
  const n = GRADE_STARS[grade];
  return (
    <span role="img" aria-label={`${label}: ${n}/5, ${word}`} className={cx("inline-flex shrink-0 items-center gap-0.5", className)}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={i < n ? "text-star" : "text-star-empty"}>
          <path
            d="M12 2.8l2.83 5.73 6.32.92-4.58 4.46 1.08 6.3L12 17.24l-5.65 2.97 1.08-6.3L2.85 9.45l6.32-.92L12 2.8z"
            fill={i < n ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth={1.6}
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </span>
  );
}
