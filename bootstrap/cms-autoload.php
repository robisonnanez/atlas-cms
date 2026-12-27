<?php

foreach (require __DIR__.'/cms-class-aliases.php' as $class => $alias) {
    class_alias($class, $alias);
}
