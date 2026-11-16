import { AnimatePresence } from 'framer-motion'
import { Dialog } from '@/components/ui/dialog'
import { AddExercise } from '@/components/workout/add-exercise'
import { ExerciseCard } from '@/components/workout/exercise-card'
import { EmptyState } from '@/components/ui/empty'
import { IconDumbbell } from '@/components/icons'

export function MuscleDialog({ open, onClose, muscle, exercises, date }) {
  if (!muscle) return null
  return (
    <Dialog
      open={open}
      onClose={onClose}
      tag={muscle.label}
      title={`Log today's ${muscle.label.toLowerCase()}`}
      description="Add an exercise, then record each set as you complete it."
    >
      <AddExercise date={date} muscleGroup={muscle.key} />

      <div className="mt-6">
        {exercises.length === 0 ? (
          <EmptyState
            icon={<IconDumbbell className="h-5 w-5" />}
            title={`No ${muscle.label.toLowerCase()} exercises yet`}
            description="Add one above to start logging sets."
          />
        ) : (
          <div className="flex flex-col gap-6">
            <AnimatePresence initial={false}>
              {exercises.map((ex, idx) => (
                <ExerciseCard
                  key={ex.id}
                  ex={ex}
                  date={date}
                  muscle={muscle}
                  position={idx + 1}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </Dialog>
  )
}
