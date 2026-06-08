import * as React from "react";
import {
  Gantt,
  Task,
  EventOption,
  StylingOption,
  ViewMode,
  DisplayOption,
} from "gantt-task-react";
import { createHeaderLocal } from "./task-list-header";
import { ViewSwitcher } from "./view-switcher";
import { IInputs } from "../generated/ManifestTypes";
import { createTooltip } from "./gantt-tooltip";
import { createTaskListLocal } from "./task-list-table";
import { isErrorDialogOptions } from "../helper";
import { LinkingContext } from "../gantt-context";

export type UniversalGanttProps = {
  context: ComponentFramework.Context<IInputs>;
  tasks: Task[];
  locale: string;
  recordDisplayName: string;
  startDisplayName: string;
  endDisplayName: string;
  progressDisplayName: string;
  startFieldName: string;
  endFieldName: string;
  progressFieldName: string;
  parentFieldName: string;
  includeTime: boolean;
  isProgressing: boolean;
  crmUserTimeOffset: number;
  fontSize: string;
  ganttHeight?: number;
  rowHeight: number;
  headerHeight: number;
  listCellWidth: string;
  columnWidthQuarter: number;
  columnWidthHalf: number;
  columnWidthDay: number;
  columnWidthWeek: number;
  columnWidthMonth: number;
  onViewChange: (viewMode: ViewMode) => void;
  onExpanderStateChange: (itemId: string, expanderState: boolean) => void;
} & EventOption &
  DisplayOption;

/** Returns true if adding (targetId depends on sourceId) would create a cycle. */
function wouldCreateCycle(
  tasks: Task[],
  sourceId: string,
  targetId: string
): boolean {
  const depsMap: { [id: string]: string[] } = {};
  for (const t of tasks) {
    depsMap[t.id] = t.dependencies || [];
  }
  const visited = new Set<string>();
  const canReach = (from: string): boolean => {
    if (from === targetId) return true;
    if (visited.has(from)) return false;
    visited.add(from);
    return (depsMap[from] || []).some((dep) => canReach(dep));
  };
  return canReach(sourceId);
}

export const UniversalGantt: React.FunctionComponent<UniversalGanttProps> = (
  props
) => {
  const [view, setView] = React.useState(props.viewMode);
  const [isLinkingMode, setIsLinkingMode] = React.useState(false);
  const { context } = props;

  // ── Existing event handlers ──────────────────────────────────────
  const handleDateChange = async (task: Task) => {
    const recordRef =
      context.parameters.entityDataSet.records[task.id].getNamedReference();
    const entityName =
      recordRef.etn || ((recordRef as any).logicalName as string);
    let resultState = true;
    try {
      await context.webAPI.updateRecord(entityName, task.id, {
        [props.endFieldName]: new Date(
          task.end.getTime() - props.crmUserTimeOffset * 60000
        ),
        [props.startFieldName]: new Date(
          task.start.getTime() - props.crmUserTimeOffset * 60000
        ),
      });
    } catch (e) {
      if (isErrorDialogOptions(e)) {
        context.navigation.openErrorDialog(e);
      } else {
        console.error(e);
      }
      resultState = false;
    }
    context.parameters.entityDataSet.refresh();
    return resultState;
  };

  const handleProgressChange = async (task: Task) => {
    const recordRef =
      context.parameters.entityDataSet.records[task.id].getNamedReference();
    const entityName =
      recordRef.etn || ((recordRef as any).logicalName as string);
    let resultState = true;
    try {
      await context.webAPI.updateRecord(entityName, task.id, {
        [props.progressFieldName]: task.progress,
      });
    } catch (e) {
      if (isErrorDialogOptions(e)) {
        context.navigation.openErrorDialog(e);
      } else {
        console.error(e);
      }
      resultState = false;
    }
    context.parameters.entityDataSet.refresh();
    return resultState;
  };

  const handleOpenRecord = async (task: Task) => {
    const recordRef =
      context.parameters.entityDataSet.records[task.id].getNamedReference();
    context.parameters.entityDataSet.openDatasetItem(recordRef);
  };

  const handleSelect = (task: Task, isSelected: boolean) => {
    if (isSelected) {
      context.parameters.entityDataSet.setSelectedRecordIds([task.id]);
    } else {
      context.parameters.entityDataSet.clearSelectedRecordIds();
    }
  };

  const handleExpanderClick = (task: Task) => {
    props.onExpanderStateChange(task.id, !!task.hideChildren);
  };

  // ── Dependency linking handler ───────────────────────────────────
  const handleDependencyCreate = async (sourceId: string, targetId: string) => {
    if (sourceId === targetId) return;

    // Guard: connection already exists
    const targetTask = props.tasks.find((t) => t.id === targetId);
    if (targetTask && (targetTask.dependencies || []).includes(sourceId)) {
      return;
    }

    // Guard: circular dependency
    if (wouldCreateCycle(props.tasks, sourceId, targetId)) {
      await context.navigation.openAlertDialog({
        text: "Cannot create this dependency — it would create a circular dependency between milestones.",
        confirmButtonLabel: "OK",
      });
      return;
    }

    const sourceTask = props.tasks.find((t) => t.id === sourceId);
    if (!sourceTask || !targetTask) return;

    // Date recalculation: B keeps its duration, starts when A ends
    const durationMs = targetTask.end.getTime() - targetTask.start.getTime();
    const newStart = new Date(sourceTask.end.getTime());
    const newEnd = new Date(newStart.getTime() + durationMs);

    // Build the update payload
    const updatePayload: Record<string, unknown> = {
      [props.endFieldName]: new Date(
        newEnd.getTime() - props.crmUserTimeOffset * 60000
      ),
      [props.startFieldName]: new Date(
        newStart.getTime() - props.crmUserTimeOffset * 60000
      ),
    };

    // Persist the dependency link via the parentRecord lookup, if configured
    if (props.parentFieldName) {
      try {
        const sourceRef =
          context.parameters.entityDataSet.records[
            sourceId
          ].getNamedReference();
        const sourceEntityName =
          sourceRef.etn || ((sourceRef as any).logicalName as string);
        const metadata = await context.utils.getEntityMetadata(
          sourceEntityName
        );
        const entitySetName = (metadata as any).EntitySetName as
          | string
          | undefined;
        if (entitySetName) {
          updatePayload[
            `${props.parentFieldName}@odata.bind`
          ] = `/${entitySetName}(${sourceId})`;
        }
      } catch (metaErr) {
        console.warn(
          "Could not read entity metadata for parent record binding:",
          metaErr
        );
      }
    }

    // Apply the update
    const targetRef =
      context.parameters.entityDataSet.records[targetId].getNamedReference();
    const targetEntityName =
      targetRef.etn || ((targetRef as any).logicalName as string);

    try {
      await context.webAPI.updateRecord(
        targetEntityName,
        targetId,
        updatePayload
      );
    } catch (updateErr) {
      if (isErrorDialogOptions(updateErr)) {
        context.navigation.openErrorDialog(updateErr);
      } else {
        console.error("Failed to save dependency:", updateErr);
      }
      return;
    }

    context.parameters.entityDataSet.refresh();
  };

  // ── Styling ──────────────────────────────────────────────────────
  const formatDateShort = (value: Date, includeTime?: boolean) => {
    return context.formatting.formatDateShort(value, includeTime);
  };

  const options: StylingOption & EventOption = {
    fontSize: props.fontSize,
    fontFamily: "SegoeUI, Segoe UI",
    headerHeight: props.headerHeight,
    rowHeight: props.rowHeight,
    barCornerRadius: 0,
    listCellWidth: props.listCellWidth,
    TaskListHeader: createHeaderLocal(
      props.recordDisplayName,
      props.startDisplayName,
      props.endDisplayName
    ),
    TooltipContent: createTooltip(
      props.startDisplayName,
      props.endDisplayName,
      props.progressDisplayName,
      context.resources.getString("Duration"),
      context.resources.getString("Duration_Metric"),
      props.includeTime,
      formatDateShort
    ),
    TaskListTable: createTaskListLocal(
      props.includeTime,
      handleOpenRecord,
      formatDateShort
    ),
  };

  switch (view) {
    case ViewMode.Month:
      options.columnWidth = props.columnWidthMonth;
      break;
    case ViewMode.Week:
      options.columnWidth = props.columnWidthWeek;
      break;
    case ViewMode.Day:
      options.columnWidth = props.columnWidthDay;
      break;
    case ViewMode.HalfDay:
      options.columnWidth = props.columnWidthHalf;
      break;
    default:
      options.columnWidth = props.columnWidthQuarter;
  }

  if (props.isProgressing) {
    options.onProgressChange = handleProgressChange;
  }

  // Disable bar-dragging while in link mode so the two interactions don't conflict
  const effectiveTasks = isLinkingMode
    ? props.tasks.map((t) => ({ ...t, isDisabled: true }))
    : props.tasks;

  const linkModeButtonClass = [
    "Gantt-Button",
    "Gantt-Button_Link-Mode",
    isLinkingMode
      ? "Gantt-Button_Link-Mode--active"
      : "Gantt-Button_Link-Mode--inactive",
  ].join(" ");

  return (
    <LinkingContext.Provider
      value={{ isLinkingMode, onDependencyCreate: handleDependencyCreate }}
    >
      <div className="Gantt-Wrapper">
        <div style={{ display: "flex", alignItems: "center" }}>
          <ViewSwitcher
            context={context}
            onViewChange={(viewMode) => {
              props.onViewChange(viewMode);
              setView(viewMode);
            }}
          />
          <button
            className={linkModeButtonClass}
            onClick={() => setIsLinkingMode((prev) => !prev)}
            title={
              isLinkingMode
                ? "Exit dependency link mode"
                : "Enter dependency link mode — drag ⛓ from one row to another"
            }
          >
            {isLinkingMode ? "✕ Link Mode" : "⛓ Link"}
          </button>
        </div>
        {isLinkingMode && (
          <div className="Gantt-Link-Mode-Banner">
            Drag the ⛓ handle from a milestone/task to another row to create a
            dependency. The target&apos;s dates will shift to start when the
            source ends.
          </div>
        )}
        <Gantt
          {...props}
          {...options}
          tasks={effectiveTasks}
          viewMode={view}
          onDoubleClick={handleOpenRecord}
          onDateChange={handleDateChange}
          onSelect={handleSelect}
          onExpanderClick={handleExpanderClick}
        />
      </div>
    </LinkingContext.Provider>
  );
};
