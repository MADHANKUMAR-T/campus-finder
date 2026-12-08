import { Link } from 'react-router-dom';
import { Calendar, MapPin, Tag, ArrowRight, ImageOff } from 'lucide-react';
import { FoundItem, LostItem } from '../types';
import { formatDate } from '../lib/constants';
import { StatusBadge } from './StatusBadge';

export function FoundItemCard({ item }: { item: FoundItem }) {
  const imageUrl = item.publicImages?.[0]?.url;

  return (
    <article className="cf-card-hover flex flex-col overflow-hidden">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={item.itemName}
            className="h-full w-full object-cover transition duration-300 hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center text-slate-400">
            <ImageOff className="h-8 w-8" />
            <span className="mt-1 text-xs">No preview image</span>
          </div>
        )}
        <div className="absolute left-3 top-3">
          <StatusBadge status={item.status} />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-1.5 text-xs font-medium text-blue-600">
          <Tag className="h-3.5 w-3.5" />
          <span>{item.category}</span>
        </div>

        <h3 className="mt-1.5 line-clamp-1 font-display text-lg font-bold text-slate-900">
          {item.itemName}
        </h3>

        <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{item.publicDescription}</p>

        <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{item.approximateLocation}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>Found {formatDate(item.dateFound)}</span>
          </div>
        </div>

        <div className="mt-5">
          <Link
            to={`/found-items/${item.id}`}
            className="cf-btn-secondary w-full justify-between text-slate-800 hover:border-blue-300 hover:text-blue-700"
          >
            <span>View Details</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function LostItemCard({ item }: { item: LostItem }) {
  const imageUrl = item.images?.[0]?.url;

  return (
    <article className="cf-card-hover flex flex-col overflow-hidden">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={item.itemName}
            className="h-full w-full object-cover transition duration-300 hover:scale-[1.03]"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center text-slate-400">
            <ImageOff className="h-8 w-8" />
            <span className="mt-1 text-xs">No image attached</span>
          </div>
        )}
        <div className="absolute left-3 top-3">
          <StatusBadge status={item.status} />
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center gap-1.5 text-xs font-medium text-blue-600">
          <Tag className="h-3.5 w-3.5" />
          <span>{item.category}</span>
        </div>

        <h3 className="mt-1.5 line-clamp-1 font-display text-lg font-bold text-slate-900">
          {item.itemName}
        </h3>

        <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{item.description}</p>

        <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">{item.locationLost}</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span>Lost {formatDate(item.dateLost)}</span>
          </div>
        </div>

        <div className="mt-5">
          <Link
            to={`/lost-items/${item.id}`}
            className="cf-btn-secondary w-full justify-between text-slate-800 hover:border-blue-300 hover:text-blue-700"
          >
            <span>View Details</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
