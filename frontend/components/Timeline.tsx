import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Crop, TimelineItem } from '@/types/crop';

interface TimelineProps {
  crops: Crop[];
}

export const Timeline: React.FC<TimelineProps> = ({ crops }) => {
  const timelineData = useMemo(() => {
    if (crops.length === 0) return { items: [], startDate: new Date(), endDate: new Date(), totalDays: 0 };

    const allDates = crops.flatMap(crop => [
      new Date(crop.sowingDate),
      new Date(crop.harvestDate)
    ]);

    const startDate = new Date(Math.min(...allDates.map(d => d.getTime())));
    const endDate = new Date(Math.max(...allDates.map(d => d.getTime())));
    const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    const items: TimelineItem[] = crops.map(crop => {
      const cropStart = new Date(crop.sowingDate);
      const cropEnd = new Date(crop.harvestDate);
      const cropDays = Math.ceil((cropEnd.getTime() - cropStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      const startPosition = Math.ceil((cropStart.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
      
      const now = new Date();
      const isActive = now >= cropStart && now <= cropEnd;

      return {
        crop,
        startPosition: (startPosition / totalDays) * 100,
        width: (cropDays / totalDays) * 100,
        isActive,
      };
    });

    return { items, startDate, endDate, totalDays };
  }, [crops]);

  if (crops.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No crops added yet</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Growing Timeline</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scrollView}>
        <View style={styles.timeline}>
          {timelineData.items.map((item, index) => (
            <View key={item.crop.id} style={styles.timelineRow}>
              <View style={styles.cropLabel}>
                <Text style={styles.cropName} numberOfLines={1}>
                  {item.crop.name}
                </Text>
              </View>
              <View style={styles.timelineTrack}>
                <View
                  style={[
                    styles.timelineBar,
                    {
                      left: `${item.startPosition}%`,
                      width: `${item.width}%`,
                      backgroundColor: item.crop.color,
                      opacity: item.isActive ? 1 : 0.7,
                    },
                  ]}
                >
                  {item.isActive && <View style={styles.activeIndicator} />}
                </View>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
      <View style={styles.dateRange}>
        <Text style={styles.dateText}>
          {timelineData.startDate.toLocaleDateString()} - {timelineData.endDate.toLocaleDateString()}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  emptyContainer: {
    backgroundColor: '#1E1E1E',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyText: {
    color: '#888888',
    fontSize: 16,
  },
  scrollView: {
    marginBottom: 12,
  },
  timeline: {
    minWidth: 400,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    marginBottom: 8,
  },
  cropLabel: {
    width: 100,
    paddingRight: 12,
  },
  cropName: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '500',
  },
  timelineTrack: {
    flex: 1,
    height: 24,
    backgroundColor: '#2A2A2A',
    borderRadius: 12,
    position: 'relative',
  },
  timelineBar: {
    position: 'absolute',
    height: '100%',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activeIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  dateRange: {
    alignItems: 'center',
  },
  dateText: {
    color: '#888888',
    fontSize: 12,
  },
});