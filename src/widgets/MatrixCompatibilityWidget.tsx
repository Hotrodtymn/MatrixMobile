"use no memo";
import React from 'react';
import { FlexWidget, TextWidget } from 'react-native-android-widget';
import type { WidgetInfo, WidgetTaskHandlerProps, WidgetRepresentation } from 'react-native-android-widget';
import { taskTheme } from '../components/tasks/taskTheme';
import { TODAY_WIDGET_URI } from '../services/todayWidgetNavigation';
import { loadTodayWidget } from './loadTodayWidget';
import { priorityPresentation, WIDGET_NAME } from './todayWidgetModel';
import type { TodayWidgetModel } from './todayWidgetModel';
import { enqueueWidgetRender } from './widgetRenderQueue';

type WidgetSize = Pick<WidgetInfo, 'width' | 'height'>;
type WidgetLayoutProps = WidgetSize & { model: TodayWidgetModel; light: boolean; fontScale: number };

function availableSize(value: number | undefined, fallback: number) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : fallback;
}

export function MatrixTodayWidget({ model, width, height, light, fontScale }: WidgetLayoutProps) {
  const theme = taskTheme(light);
  const short = height < 80;
  const padding = short ? 4 : 6;
  const horizontalPadding = width >= 220 ? 10 : padding;
  const gap = short ? 2 : 3;
  const headingSize = short ? 12 : 14;
  const bodySize = short ? 10 : 11;
  const detailSize = short ? 9 : 10;

  // Leave room for Android TextView font padding, the alarm card, and launcher size rounding.
  const line = (fontSize: number) => Math.ceil(fontSize * Math.max(1, fontScale) * 1.35);
  const headerHeight = Math.max(18, line(headingSize));
  const rowPadding = short ? 1 : 2;
  const rowHeight = line(bodySize) + 2 * rowPadding;
  const alarmHeight = line(detailSize) + (short ? 4 : 6);
  const remaining = height - 2 * padding - headerHeight - alarmHeight - 2 * gap;
  const limit = Math.max(0, Math.min(short ? 1 : 5, Math.floor(remaining / rowHeight)));
  const rows = model.rows.slice(0, limit);
  const showFooter = height >= 120 && remaining - Math.max(1, rows.length) * rowHeight >= line(detailSize) + gap;
  const alarmColor = model.warning ? theme.error : theme.text;

  return (
    <FlexWidget
      style={{ width: 'match_parent', height: 'match_parent', paddingVertical: padding, paddingHorizontal: horizontalPadding, borderRadius: 14, backgroundColor: theme.background }}
      clickAction="OPEN_URI"
      clickActionData={{ uri: TODAY_WIDGET_URI }}
      accessibilityLabel="Matrix Today. Open Today Dashboard"
    >
      <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center' }}>
        <FlexWidget style={{ width: headerHeight, height: headerHeight, borderRadius: 6, borderWidth: 1, borderColor: theme.accent, backgroundColor: theme.selected, alignItems: 'center', justifyContent: 'center', marginRight: gap + 2 }}>
          <TextWidget text="M" maxLines={1} style={{ color: theme.accent, fontSize: headingSize - 2, fontWeight: '800' }} />
        </FlexWidget>
        <TextWidget text="Today" maxLines={1} style={{ color: theme.text, fontSize: headingSize, fontWeight: '800', marginRight: gap + 2 }} />
        <FlexWidget style={{ flex: 1, width: 0, alignItems: 'flex-end' }}>
          <TextWidget text={model.date} maxLines={1} truncate="END" style={{ color: theme.muted, fontSize: detailSize }} />
        </FlexWidget>
      </FlexWidget>
      {model.state === 'error' ? (
        <FlexWidget style={{ width: 'match_parent', marginTop: gap, paddingHorizontal: padding, paddingVertical: gap, borderRadius: 8, backgroundColor: theme.surface }}>
          <TextWidget text="Cannot load Today" maxLines={1} truncate="END" style={{ color: theme.error, fontSize: bodySize, fontWeight: '700' }} />
          {height - 2 * padding - headerHeight - 3 * gap >= 2 * line(bodySize) && (
            <TextWidget text="Tap to open Matrix" maxLines={1} truncate="END" style={{ color: theme.muted, fontSize: detailSize }} />
          )}
        </FlexWidget>
      ) : (
        <FlexWidget style={{ width: 'match_parent', marginTop: gap }}>
          {limit > 0 && (
            <FlexWidget style={{ width: 'match_parent', borderRadius: 8, backgroundColor: theme.surface }}>
              {rows.map(row => {
                const priority = priorityPresentation(row.priority);
                return (
                  <FlexWidget key={row.id} style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center', paddingHorizontal: padding, paddingVertical: rowPadding }}>
                    <FlexWidget style={{ flex: 1, width: 0, marginRight: gap }}>
                      <TextWidget text={row.title} maxLines={1} truncate="END" style={{ color: theme.text, fontSize: bodySize, fontWeight: '700' }} />
                    </FlexWidget>
                    {priority.label !== '' && (
                      <TextWidget text={priority.label} maxLines={1} style={{ color: light ? priority.lightColor : priority.color, fontSize: detailSize, fontWeight: '800', marginRight: gap + 1 }} />
                    )}
                    <TextWidget text={row.time} maxLines={1} style={{ color: theme.muted, fontSize: detailSize }} />
                  </FlexWidget>
                );
              })}
              {rows.length === 0 && (
                <TextWidget text="No more reminders today" maxLines={1} truncate="END" style={{ color: theme.muted, fontSize: bodySize, paddingHorizontal: padding, paddingVertical: rowPadding }} />
              )}
            </FlexWidget>
          )}
          <FlexWidget style={{ width: 'match_parent', marginTop: limit > 0 ? gap : 0, paddingHorizontal: padding, paddingVertical: short ? 2 : 3, borderRadius: 8, backgroundColor: theme.selected }}>
            <TextWidget text={model.alarm} maxLines={1} truncate="END" style={{ color: alarmColor, fontSize: detailSize, fontWeight: '700' }} />
          </FlexWidget>
          {showFooter && (
            <TextWidget text={`Updated ${model.updated}`} maxLines={1} truncate="END" style={{ color: theme.muted, fontSize: detailSize, marginTop: gap }} />
          )}
        </FlexWidget>
      )}
    </FlexWidget>
  );
}

export function todayWidgetRepresentation(model: TodayWidgetModel, info: WidgetSize & Pick<WidgetInfo, 'screenInfo'>): WidgetRepresentation {
  const size = {
    width: availableSize(info.width, 180),
    height: availableSize(info.height, 80),
    fontScale: availableSize(info.screenInfo?.fontScale, 1),
  };
  return {
    light: <MatrixTodayWidget model={model} {...size} light />,
    dark: <MatrixTodayWidget model={model} {...size} light={false} />,
  };
}

// Serialize native draw submissions to prevent a slow earlier event overwriting a later snapshot.
export function compatibilityWidgetTaskHandler(props: WidgetTaskHandlerProps): Promise<void> {
  if (props.widgetInfo.widgetName !== WIDGET_NAME || !['WIDGET_ADDED', 'WIDGET_UPDATE', 'WIDGET_RESIZED'].includes(props.widgetAction)) return Promise.resolve();
  return enqueueWidgetRender(async () => {
    const model = await loadTodayWidget();
    props.renderWidget(todayWidgetRepresentation(model, props.widgetInfo));
  });
}
