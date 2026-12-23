'use client'

import React, { useState, useRef, useEffect, useLayoutEffect } from 'react'
import { TodoElement, TodoTask } from '@/types/elements'
import { useCanvasStore } from '@/store/canvasStore'
import { Bell, Check, Plus, Trash2 } from 'lucide-react'
import { formatDueDate, formatDueTime, isOverdue } from '@/lib/todoDates'
import { usePreferences, effectiveLocale } from '@/lib/preferences'

interface TodoElementViewProps {
  element: TodoElement
  isInsideColumn?: boolean
}

export function TodoElementView({ element, isInsideColumn = false }: TodoElementViewProps) {
  const updateElement = useCanvasStore((s) => s.updateElement)
  const selectedIds = useCanvasStore((s) => s.selectedElementIds)
  const canCurrentUserEdit = useCanvasStore((s) => s.canCurrentUserEdit)
  // Subscribe to the role itself: the function above is a stable reference,
  // so without this the component would not re-render when the role changes.
  useCanvasStore((s) => s.activeRole)
  useCanvasStore((s) => s.previewingTemplateId)
  useCanvasStore((s) => s.isTemplatePickerOpen)
  const canEdit = canCurrentUserEdit()
  const isSelected = selectedIds.includes(element.id)
  const { content } = element

  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [titleText, setTitleText] = useState(content.title || 'To-do List')
  const [focusedTaskId, setFocusedTaskId] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const helperDeleteCompleted = usePreferences((s) => s.prefs.helperDeleteCompleted)
  const helperAddListTitle = usePreferences((s) => s.prefs.helperAddListTitle)

  // Sync title text if updated externally
  useEffect(() => {
    if (titleText !== (content.title || 'To-do List')) {
      setTitleText(content.title || 'To-do List')
    }
  }, [content.title])

  const handleSaveTitle = () => {
    if (!canEdit) return
    setIsEditingTitle(false)
    updateElement(element.id, {
      content: { ...content, title: titleText.trim() || 'To-do List' },
    })
  }

  const toggleTask = (taskId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!canEdit) return
    const updatedTasks = content.tasks.map((t) =>
      t.id === taskId ? { ...t, done: !t.done } : t
    )
    updateElement(element.id, {
      content: { ...content, tasks: updatedTasks },
    })
  }

  const handleTaskTextChange = (taskId: string, newText: string) => {
    if (!canEdit) return
    const updatedTasks = content.tasks.map((t) =>
      t.id === taskId ? { ...t, text: newText } : t
    )
    // Update store without pushing individual keystrokes to undo history
    updateElement(
      element.id,
      { content: { ...content, tasks: updatedTasks } },
      false
    )
  }

  const handleTaskBlur = (taskId: string) => {
    setFocusedTaskId(null)
    if (!canEdit) return
    // Commit transaction on blur
    updateElement(
      element.id,
      { content: { ...content, tasks: content.tasks } },
      true
    )
  }

  const handleDeleteTask = (taskId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation()
    if (!canEdit) return
    const updatedTasks = content.tasks.filter((t) => t.id !== taskId)
    updateElement(element.id, {
      content: { ...content, tasks: updatedTasks },
    })
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>, taskId: string, index: number) => {
    if (!canEdit) return
    if (e.key === 'Enter') {
      e.preventDefault()
      const newId = `task-${Date.now()}`
      const newTask: TodoTask = {
        id: newId,
        text: '',
        done: false,
        // A new line under a sub-task is a sub-task too
        ...(content.tasks[index]?.indent ? { indent: content.tasks[index].indent } : {}),
      }
      const updatedTasks = [...content.tasks]
      updatedTasks.splice(index + 1, 0, newTask)
      updateElement(element.id, {
        content: { ...content, tasks: updatedTasks },
      })
      setFocusedTaskId(newId)
    } else if (e.key === 'Backspace' && (e.currentTarget.value === '' || e.currentTarget.value.length === 0)) {
      if (content.tasks.length > 1) {
        e.preventDefault()
        const prevTask = content.tasks[index - 1]
        handleDeleteTask(taskId)
        if (prevTask) {
          setFocusedTaskId(prevTask.id)
        }
      }
    }
  }

  const handleAddTaskBottom = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!canEdit) return
    const newId = `task-${Date.now()}`
    const newTask: TodoTask = {
      id: newId,
      text: '',
      done: false,
    }
    updateElement(element.id, {
      content: { ...content, tasks: [...content.tasks, newTask] },
    })
    setFocusedTaskId(newId)
  }

  const deleteCompleted = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!canEdit) return
    updateElement(element.id, { content: { ...content, tasks: content.tasks.filter((t) => !t.done) } })
  }

  const addListTitle = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!canEdit) return
    updateElement(element.id, { content: { ...content, hideTitle: false, title: content.title || 'To-do List' } })
    setIsEditingTitle(true)
  }

  const completedCount = content.tasks.filter((t) => t.done).length
  const totalCount = content.tasks.length
  const progressPercent = totalCount > 0 ? (completedCount / totalCount) * 100 : 0

  return (
    <div
      ref={containerRef}
      className="group/todo w-full h-full bg-white rounded-[3px] border border-milanote-border px-3 py-2.5 flex flex-col justify-start shadow-xs select-none"
      onMouseDown={(e) => {
        // Buttons and the task being typed in keep the press; anywhere else drags the card
        const target = e.target as HTMLElement
        const typing = (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') && target === document.activeElement
        if (typing || target.closest('button')) {
          e.stopPropagation()
        }
      }}
    >
      <div>
        {/* Title & Progress Header */}
        {!content.hideTitle && (
        <div className={isSelected || isEditingTitle ? 'pb-1.5 border-b border-gray-100 mb-1.5' : 'mb-1.5'}>
          <div className="flex items-start justify-between">
            {isEditingTitle && canEdit ? (
              <input
                type="text"
                autoFocus
                value={titleText}
                onChange={(e) => setTitleText(e.target.value)}
                onBlur={handleSaveTitle}
                onKeyDown={(e) => e.key === 'Enter' && handleSaveTitle()}
                className="font-serif text-[12px] font-bold text-milanote-dark bg-transparent outline-none border-b border-milanote-blue w-3/4"
              />
            ) : (
              <span
                onDoubleClick={(e) => {
                  if (!canEdit) return
                  e.stopPropagation()
                  setIsEditingTitle(true)
                }}
                className={`font-serif text-[12px] font-bold text-milanote-dark leading-snug break-words min-w-0 ${
                  canEdit ? 'cursor-text' : 'cursor-default'
                }`}
                title={canEdit ? "Double-click to edit title" : undefined}
              >
                {content.title || 'To-do List'}
              </span>
            )}
            {(isSelected || isEditingTitle) && (
              <span className="text-[10px] text-milanote-muted font-medium shrink-0 ml-2 mt-px">
                {completedCount}/{totalCount} done
              </span>
            )}
          </div>

          {/* Mini Progress Bar (shown when clicked/selected) */}
          {(isSelected || isEditingTitle) && (
            <div className="w-full h-1 bg-gray-100 rounded-full mt-1 overflow-hidden">
              <div
                style={{ width: `${progressPercent}%` }}
                className="h-full bg-milanote-blue transition-all duration-300 rounded-full"
              />
            </div>
          )}
        </div>
        )}

        {/* Task Item List */}
        <div className="space-y-[3px]">
          {content.tasks.map((task, index) => (
            <div key={task.id} style={{ paddingLeft: (task.indent ?? 0) * 18 }}>
            <div
              className="group flex items-start space-x-2 text-[11px] px-0.5 rounded hover:bg-gray-50/80 transition-colors"
            >
              {/* Checkbox button */}
              <button
                type="button"
                disabled={!canEdit}
                onClick={(e) => toggleTask(task.id, e)}
                className={`mt-[1.5px] w-3 h-3 rounded-[2px] border flex items-center justify-center shrink-0 transition-colors ${
                  task.done
                    ? 'bg-milanote-blue border-milanote-blue text-white'
                    : canEdit
                    ? 'border-gray-400/80 hover:border-milanote-blue bg-white cursor-pointer'
                    : 'border-gray-300 bg-gray-50 cursor-default'
                }`}
                title={canEdit ? (task.done ? 'Mark as incomplete' : 'Mark as completed') : undefined}
              >
                {task.done && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
              </button>

              {/* Task text: wraps onto more lines instead of being cut off */}
              <TaskText
                value={task.text}
                readOnly={!canEdit}
                autoFocus={focusedTaskId === task.id}
                onChange={(text) => handleTaskTextChange(task.id, text)}
                onBlur={() => handleTaskBlur(task.id)}
                onKeyDown={(e) => handleKeyDown(e, task.id, index)}
                placeholder={canEdit ? 'Type a task...' : ''}
                className={`${task.done ? 'line-through text-milanote-muted' : 'text-milanote-dark'} ${
                  !canEdit ? 'cursor-default' : ''
                }`}
              />

              {/* Delete Task Button */}
              {canEdit && (
                <button
                  type="button"
                  onClick={(e) => handleDeleteTask(task.id, e)}
                  className="mt-0.5 opacity-0 group-hover:opacity-100 p-0.5 text-gray-400 hover:text-red-500 rounded transition-opacity cursor-pointer"
                  title="Delete task"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
            {(task.dueDate || task.tag) && <TaskBadges task={task} />}
            </div>
          ))}
        </div>
      </div>

      {/* Helpers (Settings → Preferences → Show "helpers" on cards), shown on hover */}
      {canEdit && helperAddListTitle && content.hideTitle && content.tasks.filter((t) => t.text.trim()).length >= 2 && (
        <HelperChip label="Add a title to this list?" action="Add title" onAction={addListTitle} />
      )}
      {canEdit && helperDeleteCompleted && completedCount > 0 && (
        <HelperChip
          label={`Delete completed task${completedCount === 1 ? '' : 's'}?`}
          action="Delete"
          onAction={deleteCompleted}
        />
      )}

      {/* Add Task Button at Bottom: shown only when clicked/selected or focused (never on hover) */}
      {canEdit && (
        <button
          type="button"
          onClick={handleAddTaskBottom}
          className={`mt-1.5 pt-1 border-t border-gray-100 items-center space-x-1.5 text-[11px] text-milanote-muted hover:text-milanote-blue transition-colors w-full text-left cursor-pointer ${
            isSelected || content.tasks.length === 0 ? 'flex' : 'hidden group-focus-within/todo:flex'
          }`}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add a task</span>
        </button>
      )}
    </div>
  )
}

/** A suggestion under the list with one action, visible while the card is hovered */
function HelperChip({ label, action, onAction }: { label: string; action: string; onAction: (e: React.MouseEvent) => void }) {
  return (
    <div className="mt-1.5 hidden group-hover/todo:flex items-center justify-between gap-2 rounded bg-[#f3f4f6] px-2 py-1 text-[10.5px] text-milanote-dark/80">
      <span>{label}</span>
      <button
        type="button"
        onClick={onAction}
        className="shrink-0 font-semibold text-milanote-blue hover:underline cursor-pointer"
      >
        {action}
      </button>
    </div>
  )
}

/** Due date chip (green, red when overdue, grey when done) and coloured tag */
function TaskBadges({ task }: { task: TodoTask }) {
  const locale = usePreferences((s) => effectiveLocale(s.prefs))
  const timeFormat = usePreferences((s) => s.prefs.timeFormat)
  const overdue = !!task.dueDate && !task.done && isOverdue(task.dueDate)
  const dueClass = task.done
    ? 'bg-gray-100 text-milanote-muted'
    : overdue
    ? 'bg-[#fde8e8] text-[#d93838]'
    : 'bg-[#e4f6ea] text-[#1f8a4c]'
  return (
    <div className="flex flex-wrap items-center gap-1 pl-[26px] pb-0.5">
      {task.dueDate && (
        <span
          className={`inline-flex items-center gap-1 rounded-[3px] px-1.5 py-[1px] text-[10px] font-medium ${dueClass}`}
          title={overdue ? 'Overdue' : 'Due date'}
        >
          {task.reminder && <Bell className="w-2.5 h-2.5" aria-label="Reminder set" />}
          Due {formatDueDate(task.dueDate, locale)}
          {task.dueTime ? ` (${formatDueTime(task.dueTime, timeFormat)})` : ''}
        </span>
      )}
      {task.tag && (
        <span
          className="inline-flex items-center rounded-[3px] px-1.5 py-[1px] text-[10px] font-semibold text-white"
          style={{ backgroundColor: task.tag.color }}
        >
          {task.tag.label}
        </span>
      )}
    </div>
  )
}

/** Task text that grows to fit, so long tasks wrap instead of being cut off */
function TaskText({
  value,
  readOnly,
  autoFocus,
  onChange,
  onBlur,
  onKeyDown,
  placeholder,
  className,
}: {
  value: string
  readOnly: boolean
  autoFocus: boolean
  onChange: (text: string) => void
  onBlur: () => void
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void
  placeholder: string
  className: string
}) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = '0px'
    el.style.height = `${Math.max(15, el.scrollHeight)}px`
  }, [value])
  useEffect(() => {
    if (autoFocus) ref.current?.focus()
  }, [autoFocus])
  return (
    <textarea
      ref={ref}
      rows={1}
      readOnly={readOnly}
      value={value}
      // Enter adds a new task (handled in onKeyDown); line breaks are not part of a task
      onChange={(e) => onChange(e.target.value.replace(/\r?\n/g, ' '))}
      onBlur={onBlur}
      onKeyDown={onKeyDown}
      placeholder={placeholder}
      className={`w-full min-h-0 resize-none overflow-hidden text-[11px] leading-[15px] bg-transparent outline-none font-sans py-0 transition-colors ${className}`}
    />
  )
}
