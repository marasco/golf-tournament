export function AllowanceBadge({ allowance }: { allowance: number }) {
  return (
    <div className="flex justify-center">
      <span className="bg-augusta-gold text-gray-900 text-sm font-semibold px-4 py-1.5 rounded-full shadow">
        {allowance === 100
          ? "Netos con HCP al 100%"
          : `Netos con HCP al ${allowance}% · debajo, referencia al 100%`}
      </span>
    </div>
  );
}
