import React, { useState } from 'react';
import {
  MapPin,
  ExternalLink,
  Copy,
  Check,
  X,
  Navigation,
  Bookmark,
  Share2,
  Tag,
  Globe,
} from 'lucide-react';
import { GeocodeResult } from '../types';
import { getOsmPermalink, getOsmEntityUrl } from '../utils/geoUtils';

interface LocationDetailsModalProps {
  location: GeocodeResult | null;
  onClose: () => void;
  onSetAsOrigin: (loc: GeocodeResult) => void;
  onSetAsDestination: (loc: GeocodeResult) => void;
  onSaveAsPin: (loc: GeocodeResult) => void;
  zoom: number;
}

export const LocationDetailsModal: React.FC<LocationDetailsModalProps> = ({
  location,
  onClose,
  onSetAsOrigin,
  onSetAsDestination,
  onSaveAsPin,
  zoom,
}) => {
  const [copiedCoords, setCopiedCoords] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (!location) return null;

  const lat = parseFloat(location.lat);
  const lng = parseFloat(location.lon);
  const permalink = getOsmPermalink(lat, lng, zoom);

  const handleCopyCoords = () => {
    navigator.clipboard.writeText(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);
    setCopiedCoords(true);
    setTimeout(() => setCopiedCoords(false), 2000);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(permalink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const title = location.name || location.display_name.split(',')[0];
  const fullAddress = location.display_name;

  return (
    <div
      id="location-details-drawer"
      className="bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-200/80 p-4 w-full max-w-md animate-in slide-in-from-bottom-3 duration-200"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-blue-100 text-blue-600 shrink-0 mt-0.5">
            <MapPin className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900 truncate">{title}</h3>
            <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 leading-relaxed">
              {fullAddress}
            </p>
          </div>
        </div>
        <button
          id="close-details-drawer-btn"
          onClick={onClose}
          className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-2 gap-2 my-3">
        {/* Coordinates */}
        <div className="p-2.5 bg-slate-50 border border-slate-200/70 rounded-xl flex items-center justify-between">
          <div>
            <div className="text-[10px] uppercase font-bold text-slate-400">Coordinates</div>
            <div className="text-xs font-mono font-semibold text-slate-800 mt-0.5">
              {lat.toFixed(4)}, {lng.toFixed(4)}
            </div>
          </div>
          <button
            onClick={handleCopyCoords}
            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-white transition-colors"
            title="Copy Latitude, Longitude"
          >
            {copiedCoords ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* OSM Type & ID */}
        <div className="p-2.5 bg-slate-50 border border-slate-200/70 rounded-xl flex items-center justify-between">
          <div className="min-w-0">
            <div className="text-[10px] uppercase font-bold text-slate-400">OSM Feature</div>
            <div className="text-xs font-semibold text-slate-800 mt-0.5 capitalize truncate">
              {location.type || location.osm_type} #{location.osm_id}
            </div>
          </div>
          {location.osm_type && location.osm_id && (
            <a
              href={getOsmEntityUrl(location.osm_type, location.osm_id)}
              target="_blank"
              rel="noopener noreferrer"
              className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-white transition-colors"
              title="Open on OpenStreetMap.org"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Address Breakdown */}
      {location.address && (
        <div className="mb-3 p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-xs space-y-1">
          <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
            Address Hierarchy
          </div>
          <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px]">
            {location.address.road && (
              <div><span className="text-slate-400">Street:</span> <span className="font-medium text-slate-700">{location.address.road}</span></div>
            )}
            {location.address.suburb && (
              <div><span className="text-slate-400">Suburb:</span> <span className="font-medium text-slate-700">{location.address.suburb}</span></div>
            )}
            {location.address.city && (
              <div><span className="text-slate-400">City:</span> <span className="font-medium text-slate-700">{location.address.city}</span></div>
            )}
            {location.address.state && (
              <div><span className="text-slate-400">State/Region:</span> <span className="font-medium text-slate-700">{location.address.state}</span></div>
            )}
            {location.address.country && (
              <div><span className="text-slate-400">Country:</span> <span className="font-medium text-slate-700">{location.address.country}</span></div>
            )}
            {location.address.postcode && (
              <div><span className="text-slate-400">Postcode:</span> <span className="font-medium text-slate-700">{location.address.postcode}</span></div>
            )}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="grid grid-cols-3 gap-2">
        <button
          id="set-as-origin-btn"
          onClick={() => {
            onSetAsOrigin(location);
            onClose();
          }}
          className="py-2 px-2 rounded-xl bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1 transition-all"
        >
          <Navigation className="w-3.5 h-3.5 text-emerald-600" />
          <span>Route From</span>
        </button>

        <button
          id="set-as-dest-btn"
          onClick={() => {
            onSetAsDestination(location);
            onClose();
          }}
          className="py-2 px-2 rounded-xl bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1 transition-all"
        >
          <Navigation className="w-3.5 h-3.5 text-rose-600" />
          <span>Route To</span>
        </button>

        <button
          id="save-location-pin-btn"
          onClick={() => {
            onSaveAsPin(location);
            onClose();
          }}
          className="py-2 px-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center justify-center gap-1 transition-all shadow-xs"
        >
          <Bookmark className="w-3.5 h-3.5" />
          <span>Save Pin</span>
        </button>
      </div>

      {/* OpenStreetMap Links Footer */}
      <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
        <a
          href={permalink}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-blue-600 flex items-center gap-1 font-medium"
        >
          <Globe className="w-3.5 h-3.5 text-slate-400" />
          <span>View on OpenStreetMap</span>
        </a>

        <button
          onClick={handleCopyLink}
          className="hover:text-blue-600 flex items-center gap-1 font-medium"
        >
          {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Share2 className="w-3.5 h-3.5" />}
          <span>{copiedLink ? 'Link Copied' : 'Share Link'}</span>
        </button>
      </div>
    </div>
  );
};
