export const MarketService = {
  async getMarketPrices(state: string) {
    try {
      const url = `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070?format=json&limit=20&filters[state]=${encodeURIComponent(
        state
      )}`;
      const response = await fetch(url);
      const data = await response.json();

      if (data && data.records) {
        return data.records.map((item: any) => ({
          crop: item.commodity,
          price: item.modal_price,
          unit: "₹/quintal",
          market: item.market,
          state: item.state,
        }));
      }
      return [];
    } catch (error) {
      console.error("Failed to fetch market prices", error);
      return [];
    }
  },
};
