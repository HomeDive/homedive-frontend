'use client';

import { getFeatureIcon } from '../icons/feature-icons';
import { getImagePath, getBucketClass } from '../../lib/utils';
import ConstituencySaveButton from './ConstituencySaveButton';

interface ConstituencyListItemProps {
  result: any;
  blurb?: string;
  isSelected?: boolean;
  onCardClick: () => void;
}

export default function ConstituencyListItem({
  result,
  blurb,
  isSelected = false,
  onCardClick,
}: ConstituencyListItemProps) {
  const imagePath = getImagePath(result.constituency_code, 'card');

  const handleCardClick = () => {
    onCardClick();
  };

  return (
    <div
      className={`result-compressed-wrapper ${isSelected ? 'selected' : ''}`}
      onClick={handleCardClick}
    >
      <div className="result-compressed-image-wrapper">
        <div
          className="result-compressed-image"
          style={{ backgroundImage: `url(${imagePath})` }}
        ></div>
        <ConstituencySaveButton
          result={{
            constituencyName: result.constituencyName,
            constituency_code: result.constituency_code,
            displayName: result.displayName,
          }}
        />
      </div>
      <div className="flex-v-2 lhs side-padding-12">
        <div className="heading-medium neutral-950">{result.displayName}</div>
        <div className="body-small neutral-600 constituency-card-description">
          {blurb ??
            'This constituency offers a strong sense of place, with a mix of local services, community life, and everyday practicality that supports a broad range of lifestyles.'}
        </div>
      </div>
      <div className="flex-v-10 lhs side-padding-12">
        <div className="flex-h-10">
          {result.features
            .slice(0, 2)
            .map((feature: any, featureIndex: number) => (
              <div key={featureIndex} className="feature-pair flex-h-4">
                <div className="feature-name-badge">
                  <div className="feature-icon">
                    {getFeatureIcon(feature.name)}
                  </div>
                  <div className="label-x-small neutral-900">
                    {feature.displayName}
                  </div>
                </div>
                <div
                  className={`feature-score-badge ${getBucketClass(feature.bucket, feature.displayValue)}`}
                >
                  <div className="label-x-small neutral-0">
                    {feature.displayValue}
                  </div>
                </div>
              </div>
            ))}
        </div>
        <div className="flex-h-10">
          {result.features
            .slice(2, 4)
            .map((feature: any, featureIndex: number) => (
              <div key={featureIndex + 2} className="feature-pair flex-h-4">
                <div className="feature-name-badge">
                  <div className="feature-icon">
                    {getFeatureIcon(feature.name)}
                  </div>
                  <div className="label-x-small neutral-900">
                    {feature.displayName}
                  </div>
                </div>
                <div
                  className={`feature-score-badge ${getBucketClass(feature.bucket, feature.displayValue)}`}
                >
                  <div className="label-x-small neutral-0">
                    {feature.displayValue}
                  </div>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
