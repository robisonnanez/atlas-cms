<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/** Representa el resultado y la duración de una ejecución de tarea. */
class ScheduledTaskRun extends Model
{
    protected $fillable = [
        'scheduled_task_id',
        'status',
        'output',
        'duration_ms',
        'started_at',
        'finished_at',
    ];

    /** Define cómo Eloquent convierte los atributos al leerlos y guardarlos. */
    protected function casts(): array
    {
        return [
            'duration_ms' => 'integer',
            'started_at' => 'datetime',
            'finished_at' => 'datetime',
        ];
    }

    /** Devuelve la tarea que originó la ejecución. */
    public function task(): BelongsTo
    {
        return $this->belongsTo(ScheduledTask::class, 'scheduled_task_id');
    }
}
