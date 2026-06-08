import * as React from "react";
import { Task } from "gantt-task-react";
import { LinkingContext } from "../gantt-context";

export const createTaskListLocal = (
  includeTime: boolean,
  onClick: (task: Task) => void,
  formatDateShort: (value: Date, includeTime?: boolean) => string
): React.FunctionComponent<{
  rowHeight: number;
  rowWidth: string;
  fontFamily: string;
  fontSize: string;
  locale: string;
  tasks: Task[];
  selectedTaskId: string;
  setSelectedTask: (taskId: string) => void;
  onExpanderClick: (task: Task) => void;
}> => {
  return ({
    rowHeight,
    rowWidth,
    tasks,
    fontFamily,
    fontSize,
    selectedTaskId,
    setSelectedTask,
    onExpanderClick,
  }) => {
    const { isLinkingMode, onDependencyCreate } =
      React.useContext(LinkingContext);
    const [dropTargetId, setDropTargetId] = React.useState<string | null>(null);
    const dragSourceIdRef = React.useRef<string | null>(null);

    const handleDragStart = (
      taskId: string,
      e: React.DragEvent<HTMLDivElement>
    ) => {
      dragSourceIdRef.current = taskId;
      e.dataTransfer.effectAllowed = "link";
      e.dataTransfer.setData("text/plain", taskId);
    };

    const handleDragOver = (
      taskId: string,
      e: React.DragEvent<HTMLDivElement>
    ) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "link";
      if (dropTargetId !== taskId && taskId !== dragSourceIdRef.current) {
        setDropTargetId(taskId);
      }
    };

    const handleDragLeave = (
      taskId: string,
      e: React.DragEvent<HTMLDivElement>
    ) => {
      // Only clear if leaving to an element outside this row
      const relatedTarget = e.relatedTarget as Node | null;
      const currentTarget = e.currentTarget as Node;
      if (!relatedTarget || !currentTarget.contains(relatedTarget)) {
        if (dropTargetId === taskId) {
          setDropTargetId(null);
        }
      }
    };

    const handleDrop = (
      targetTaskId: string,
      e: React.DragEvent<HTMLDivElement>
    ) => {
      e.preventDefault();
      setDropTargetId(null);
      const sourceId =
        dragSourceIdRef.current || e.dataTransfer.getData("text/plain");
      dragSourceIdRef.current = null;
      if (sourceId && sourceId !== targetTaskId) {
        onDependencyCreate(sourceId, targetTaskId);
      }
    };

    const handleDragEnd = () => {
      dragSourceIdRef.current = null;
      setDropTargetId(null);
    };

    return (
      <div className="Gantt-Task-List_Wrapper" style={{ fontFamily, fontSize }}>
        {tasks.map((t) => {
          let expanderSymbol = "";
          if (t.hideChildren === false) {
            expanderSymbol = "▼";
          } else if (t.hideChildren === true) {
            expanderSymbol = "▶";
          }

          const isDropTarget = isLinkingMode && dropTargetId === t.id;
          const rowClass = isDropTarget
            ? "Gantt-Task-List_Row Gantt-Task-List_Row--drop-target"
            : "Gantt-Task-List_Row";

          return (
            <div
              className={rowClass}
              style={{ height: rowHeight }}
              key={`${t.id}row`}
              onClick={() => {
                if (isLinkingMode) return;
                if (selectedTaskId === t.id) {
                  setSelectedTask("");
                } else {
                  setSelectedTask(t.id);
                }
              }}
              onDragOver={
                isLinkingMode ? (e) => handleDragOver(t.id, e) : undefined
              }
              onDragLeave={
                isLinkingMode ? (e) => handleDragLeave(t.id, e) : undefined
              }
              onDrop={isLinkingMode ? (e) => handleDrop(t.id, e) : undefined}
            >
              {/* Checkbox */}
              <div className="Gantt-Task-List_Cell">
                <div
                  className={
                    selectedTaskId === t.id
                      ? "Gantt-Task-List-Checkbox__Checked"
                      : "Gantt-Task-List-Checkbox"
                  }
                />
              </div>

              {/* Name + expander / link handle */}
              <div
                className="Gantt-Task-List_Cell"
                style={{ minWidth: rowWidth, maxWidth: rowWidth }}
                title={t.name}
              >
                <div className="Gantt-Task-List_Name-Container">
                  {isLinkingMode ? (
                    <div
                      className="Gantt-Task-List_Link-Handle"
                      draggable={true}
                      onDragStart={(e) => handleDragStart(t.id, e)}
                      onDragEnd={handleDragEnd}
                      title="Drag to create a dependency"
                    >
                      ⛓
                    </div>
                  ) : (
                    <div
                      className={
                        expanderSymbol
                          ? "Gantt-Task-List_Cell__Expander"
                          : "Gantt-Task-List_Cell__Empty-Expander"
                      }
                      onClick={(e) => {
                        onExpanderClick(t);
                        e.stopPropagation();
                      }}
                    >
                      {expanderSymbol}
                    </div>
                  )}
                  <div
                    className="Gantt-Task-List_Cell__Link"
                    style={isLinkingMode ? { cursor: "default" } : undefined}
                    onClick={() => {
                      if (!isLinkingMode) onClick(t);
                    }}
                  >
                    {t.name}
                  </div>
                </div>
              </div>

              {/* Start Time */}
              <div
                className="Gantt-Task-List_Cell"
                style={{ minWidth: rowWidth, maxWidth: rowWidth }}
                title={formatDateShort(t.start, includeTime)}
              >
                &nbsp;{formatDateShort(t.start, includeTime)}
              </div>

              {/* End Time */}
              <div
                className="Gantt-Task-List_Cell"
                style={{ minWidth: rowWidth, maxWidth: rowWidth }}
                title={formatDateShort(t.end, includeTime)}
              >
                &nbsp;{formatDateShort(t.end, includeTime)}
              </div>
            </div>
          );
        })}
      </div>
    );
  };
};
