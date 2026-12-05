import { ArrowUpRight } from 'lucide-react';
import type { CropListing } from '../types.ts';
import { CropImage } from './CropImage.tsx';

interface CropCardProps {
  listing: CropListing;
  onSelect: (id: string) => void;
}

export function CropCard({ listing, onSelect }: CropCardProps) {
  const statusLabel =
    listing.status === 'active'
      ? 'Available'
      : listing.status === 'negotiating'
        ? 'Receiving Offers'
        : 'Sold';

  return (
    <article className="bg-white border border-[#DCE3D8] rounded-xl overflow-hidden flex flex-col transition-transform duration-150 hover:-translate-y-0.5">
      <a
        href={`/marketplace/${listing.id}`}
        onClick={(e) => {
          e.preventDefault();
          onSelect(listing.id);
        }}
        className="block aspect-[4/3] bg-[#EEF3EC] overflow-hidden"
      >
        <CropImage
          src={listing.imageUrls[0]}
          alt={`${listing.cropName} harvest in ${listing.villageOrLocality}, ${listing.district}, Bihar`}
          cropName={listing.cropName}
          className="w-full h-full object-cover"
        />
      </a>

      <div className="p-5 flex-1 flex flex-col justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-[#4E6155] flex flex-wrap items-center gap-1.5">
            <span>{listing.category}</span>
            <span aria-hidden="true">·</span>
            <span>{listing.district}, Bihar</span>
            <span aria-hidden="true">·</span>
            <span className={listing.status === 'sold' ? 'text-[#6B7280]' : 'text-[#2D7A4D] font-semibold'}>
              {statusLabel}
            </span>
          </div>

          <h3 className="mt-1.5 text-lg font-bold text-[#112118]">
            <a
              href={`/marketplace/${listing.id}`}
              onClick={(e) => {
                e.preventDefault();
                onSelect(listing.id);
              }}
              className="hover:text-[#14452F] transition-colors"
            >
              {listing.cropName}
            </a>
          </h3>

          <p className="mt-1 text-xs text-[#4E6155] line-clamp-2">
            {listing.qualityGrade} · Harvested {listing.harvestDate}
          </p>

          {listing.isSampleData && (
            <p className="mt-1.5 text-[11px] font-medium text-[#7C5A10]">
              Sample Demonstration Listing
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-[#EEF2EC] flex items-end justify-between gap-3">
          <div>
            <span className="block text-[11px] text-[#4E6155]">Expected Rate</span>
            <span className="text-lg font-mono tabular-nums font-bold text-[#14452F]">
              ₹{listing.expectedPricePerQuintal.toLocaleString('en-IN')}
              <span className="text-xs font-sans font-normal text-[#4E6155]">/qtl</span>
            </span>
          </div>

          <div className="text-right">
            <span className="block text-[11px] text-[#4E6155]">Quantity</span>
            <span className="text-sm font-mono tabular-nums font-semibold text-[#112118]">
              {listing.quantityQuintals} qtl
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSelect(listing.id)}
          className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#FAF8F3] hover:bg-[#14452F] text-[#14452F] hover:text-white border border-[#DCE3D8] hover:border-[#14452F] text-sm font-semibold transition-colors duration-150"
        >
          <span>View &amp; Submit Offer</span>
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>
    </article>
  );
}
