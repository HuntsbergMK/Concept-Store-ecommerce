<?php
/**
 * Route registry + JSON dispatcher.
 *
 * Patterns support named parameters:
 *   {id}   -> [0-9]+
 *   {slug} -> [a-z0-9-]+
 *   other  -> [^/]+
 *
 * Handler shape: [ControllerClass, 'action'] (controller constructed with no
 * args) or a Closure(array $params). Middleware is a list of callables.
 * POST/PUT/PATCH/DELETE go through Csrf::validate() unless marked 'csrf_exempt'
 * (webhooks use HMAC signatures instead — see Router::dispatch).
 */
declare(strict_types=1);

namespace App\Core;

class Router
{
    /** @var array<int, array{method:string, regex:string, handler:mixed, middleware:callable[], exempt:bool}> */
    private array $routes = [];

    /** @param callable|array{0:class-string,1:string}|callable $handler */
    public function add(string $method, string $pattern, $handler, array $middleware = [], bool $csrfExempt = false): void
    {
        $this->routes[] = [
            'method'   => strtoupper($method),
            'regex'    => self::compile($pattern),
            'handler'  => $handler,
            'middleware' => $middleware,
            'exempt'   => $csrfExempt,
        ];
    }

    public function get(string $pattern, $handler, array $middleware = []): void
    {
        $this->add('GET', $pattern, $handler, $middleware);
    }

    public function post(string $pattern, $handler, array $middleware = [], bool $csrfExempt = false): void
    {
        $this->add('POST', $pattern, $handler, $middleware, $csrfExempt);
    }

    public function put(string $pattern, $handler, array $middleware = []): void
    {
        $this->add('PUT', $pattern, $handler, $middleware);
    }

    public function patch(string $pattern, $handler, array $middleware = []): void
    {
        $this->add('PATCH', $pattern, $handler, $middleware);
    }

    public function delete(string $pattern, $handler, array $middleware = []): void
    {
        $this->add('DELETE', $pattern, $handler, $middleware);
    }

    public function dispatch(string $method, string $uri): void
    {
        $method = strtoupper($method);
        $path   = rawurldecode(parse_url($uri, PHP_URL_PATH) ?? '/');
        $path   = trim($path, '/');

        $route  = null;
        $params = [];
        foreach ($this->routes as $candidate) {
            if ($candidate['method'] !== $method || !preg_match($candidate['regex'], $path, $m)) {
                continue;
            }
            $route = $candidate;
            foreach ($m as $key => $value) {
                if (is_string($key)) {
                    $params[$key] = $value;
                }
            }
            break;
        }

        if ($route === null) {
            throw HttpException::notFound();
        }

        // CSRF gate on state-changing methods (webhooks are HMAC-exempt).
        if (!$route['exempt'] && in_array($method, ['POST', 'PUT', 'PATCH', 'DELETE'], true) && !Csrf::validate()) {
            throw new HttpException(419, 'csrf_invalid');
        }

        $next = static function () use ($route, $params): void {
            $handler = $route['handler'];
            if ($handler instanceof \Closure) {
                $handler($params);
                return;
            }
            /** @var array{0: class-string, 1: string} $handler */
            $controller = new $handler[0]();
            $controller->{$handler[1]}($params);
        };

        // Per-route middleware (innermost first, outermost last).
        foreach (array_reverse($route['middleware']) as $mw) {
            $prev = $next;
            $next = static function () use ($mw, $prev): void {
                $mw($prev);
            };
        }

        $next();
    }

    private static function compile(string $pattern): string
    {
        $clean = trim($pattern, '/');
        if ($clean === '') {
            return '#^$#';
        }

        $regex   = '';
        $offset  = 0;
        $matches = [];
        preg_match_all('/\{([a-z0-9_]+)\}/', $clean, $matches, PREG_OFFSET_CAPTURE);

        foreach ($matches[1] as $i => $nameMatch) {
            $start = $matches[0][$i][1];
            $regex .= preg_quote(substr($clean, $offset, $start - $offset), '#');
            $name  = $nameMatch[0];
            $regex .= $name === 'id'
                ? '(?P<id>[0-9]+)'
                : ($name === 'slug' ? '(?P<slug>[a-z0-9-\p{L}\p{N}]+)' : '(?P<' . $name . '>[^/]+)');
            $offset = $start + strlen($matches[0][$i][0]);
        }

        $regex .= preg_quote(substr($clean, $offset), '#');
        return '#^' . $regex . '/?$#u';
    }
}