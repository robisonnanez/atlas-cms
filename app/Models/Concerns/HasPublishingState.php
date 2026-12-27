<?php

namespace App\Models\Concerns;

use Atlas\Plugins\Application\CmsHookManager;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;

/** Centraliza los estados editoriales y las consultas de publicación. */
trait HasPublishingState
{
    public const STATUS_DRAFT = 'draft';

    public const STATUS_IN_REVIEW = 'in_review';

    public const STATUS_SCHEDULED = 'scheduled';

    public const STATUS_PUBLISHED = 'published';

    public const STATUS_ARCHIVED = 'archived';

    /** Enumera los estados que puede adoptar un contenido. */
    public static function allowedStatuses(): array
    {
        return [
            self::STATUS_DRAFT,
            self::STATUS_IN_REVIEW,
            self::STATUS_SCHEDULED,
            self::STATUS_PUBLISHED,
            self::STATUS_ARCHIVED,
        ];
    }

    /** Selecciona contenido publicado según su estado y las fechas de vigencia. */
    public function scopePublished(Builder $query): Builder
    {
        return $query->where(function (Builder $builder) {
            $builder->where(function (Builder $q) {
                $q->where('status', self::STATUS_PUBLISHED)
                    ->where(function (Builder $sub) {
                        $sub->whereNull('published_at')
                            ->orWhere('published_at', '<=', now());
                    });
            })->orWhere(function (Builder $q) {
                $q->where('status', self::STATUS_SCHEDULED)
                    ->whereNotNull('published_at')
                    ->where('published_at', '<=', now());
            });
        });
    }

    /** Selecciona los borradores. */
    public function scopeDraft(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_DRAFT);
    }

    /** Selecciona contenido que espera revisión. */
    public function scopeInReview(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_IN_REVIEW);
    }

    /** Selecciona contenido programado para publicar. */
    public function scopeScheduled(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_SCHEDULED);
    }

    /** Selecciona contenido archivado. */
    public function scopeArchived(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_ARCHIVED);
    }

    /** Aplica a la consulta el estado editorial solicitado. */
    public function scopeWithStatus(Builder $query, string $status): Builder
    {
        return $query->where('status', $status);
    }

    /** Indica si el contenido tiene estado publicado. */
    public function isPublished(): bool
    {
        if ($this->status === self::STATUS_PUBLISHED) {
            return is_null($this->published_at) || $this->published_at->isPast();
        }

        if ($this->status === self::STATUS_SCHEDULED) {
            return ! is_null($this->published_at) && $this->published_at->isPast();
        }

        return false;
    }

    /** Indica si el contenido sigue como borrador. */
    public function isDraft(): bool
    {
        return $this->status === self::STATUS_DRAFT;
    }

    /** Indica si el contenido se encuentra en revisión. */
    public function isInReview(): bool
    {
        return $this->status === self::STATUS_IN_REVIEW;
    }

    /** Indica si el contenido está programado. */
    public function isScheduled(): bool
    {
        return $this->status === self::STATUS_SCHEDULED;
    }

    /** Indica si el contenido está archivado. */
    public function isArchived(): bool
    {
        return $this->status === self::STATUS_ARCHIVED;
    }

    /** Guarda una transición permitida y ajusta los datos de publicación. */
    public function transitionTo(string $newStatus, ?CarbonInterface $publishedAt = null): self
    {
        if (! in_array($newStatus, self::allowedStatuses(), true)) {
            throw new \InvalidArgumentException("Estado de publicación inválido: {$newStatus}");
        }

        $oldStatus = $this->status;
        $this->status = $newStatus;

        if ($newStatus === self::STATUS_PUBLISHED) {
            if ($publishedAt) {
                $this->published_at = $publishedAt;
            } elseif (is_null($this->published_at) || $this->published_at->isFuture()) {
                $this->published_at = now();
            }
        } elseif ($newStatus === self::STATUS_SCHEDULED) {
            if ($publishedAt) {
                $this->published_at = $publishedAt;
            } elseif (is_null($this->published_at)) {
                $this->published_at = now()->addHour();
            }
        } elseif (in_array($newStatus, [self::STATUS_DRAFT, self::STATUS_IN_REVIEW, self::STATUS_ARCHIVED], true)) {
            if ($publishedAt) {
                $this->published_at = $publishedAt;
            }
        }

        $this->save();

        if (app()->bound(CmsHookManager::class)) {
            app(CmsHookManager::class)->doAction('content.status_changed', $this, $oldStatus, $newStatus);
        }

        if (function_exists('activity')) {
            activity('content')
                ->performedOn($this)
                ->event('status_changed')
                ->withProperties([
                    'old_status' => $oldStatus,
                    'new_status' => $newStatus,
                    'published_at' => $this->published_at?->toIso8601String(),
                ])
                ->log("Estado cambiado de '{$oldStatus}' a '{$newStatus}'");
        }

        return $this;
    }
}
