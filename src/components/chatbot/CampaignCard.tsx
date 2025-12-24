'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export interface CampaignCardData {
  id: string;
  title?: string;
  description?: string;
  discountType?: string;
  discountValue?: number;
  startDate?: string;
  endDate?: string;
  applicablePrice?: number;
}

interface CampaignCardProps {
  campaign: CampaignCardData;
  onViewCampaign?: (campaignId: string) => void;
  className?: string;
}

export function CampaignCard({ campaign, onViewCampaign, className }: CampaignCardProps) {
  const formatDiscount = () => {
    if (campaign.discountValue === undefined) return null;
    if (campaign.discountType === 'PERCENTAGE') {
      return `%${campaign.discountValue} İndirim`;
    }
    return `${campaign.discountValue} ${campaign.discountType || 'TL'} İndirim`;
  };

  const handleViewCampaign = () => {
    if (onViewCampaign) {
      onViewCampaign(campaign.id);
    }
  };

  return (
    <Card className={`border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10 ${className || ''}`}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <CardTitle className="text-lg">{campaign.title || 'Kampanya'}</CardTitle>
          {formatDiscount() && (
            <span className="bg-primary text-primary-foreground px-3 py-1 rounded-full text-sm font-bold">
              {formatDiscount()}
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {campaign.description && (
          <p className="text-sm text-gray-700 mb-3">{campaign.description}</p>
        )}
        {(campaign.startDate || campaign.endDate) && (
          <p className="text-xs text-gray-500 mb-3">
            {campaign.startDate && `Başlangıç: ${new Date(campaign.startDate).toLocaleDateString('tr-TR')}`}
            {campaign.startDate && campaign.endDate && ' • '}
            {campaign.endDate && `Bitiş: ${new Date(campaign.endDate).toLocaleDateString('tr-TR')}`}
          </p>
        )}
        {onViewCampaign && (
          <Button onClick={handleViewCampaign} variant="outline" size="sm" className="w-full">
            Kampanyayı Görüntüle
          </Button>
        )}
      </CardContent>
    </Card>
  );
}




