import { BASE_URL } from '@/app/config';
import { Advisory } from '@/types';

export interface FetchAlertsParams {
  lat?: number;
  lon?: number;
  locationName?: string;
  sessionId?: string;
  crops?: string[];
}

export const fetchAlerts = async (params: FetchAlertsParams): Promise<Advisory[]> => {
  const search = new URLSearchParams();
  if (params.lat !== undefined && params.lon !== undefined) {
    search.set('lat', String(params.lat));
    search.set('lon', String(params.lon));
  }
  if (params.locationName) search.set('location_name', params.locationName);
  if (params.sessionId) search.set('session_id', params.sessionId);
  if (params.crops && params.crops.length > 0) {
    search.set('crops', params.crops.join(','));
  }

  const response = await fetch(`${BASE_URL}/alerts?${search.toString()}`);
  if (!response.ok) {
    throw new Error(`Failed to load alerts (${response.status})`);
  }
  const data = await response.json();
  return data.alerts || [];
};

export const triggerCallAlert = async (
  phone: string,
  alert: string,
  language = 'en-IN'
): Promise<boolean> => {
  try {
    const response = await fetch(`${BASE_URL}/alerts/trigger-call`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ phone, alert, language }),
    });
    const data = await response.json();
    if (data.success) {
      console.log('Call triggered successfully!');
      return true;
    }
    console.warn('Call alert not placed:', data.message || data.error);
    return false;
  } catch (err) {
    console.error('Error calling alert API:', err);
    return false;
  }
};
