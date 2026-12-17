        local key = KEYS[1]
        local window_ms = tonumber(ARGV[1])
        local limit = tonumber(ARGV[2])
        local member = ARGV[3]

        local t = redis.call("TIME")
        local now_ms = tonumber(t[1]) * 1000 + math.floor(tonumber(t[2]) / 1000)

        redis.call("ZREMRANGEBYSCORE", key, 0, now_ms - window_ms)

        local count = redis.call("ZCARD", key)
        if count < limit then
            redis.call("ZADD", key, now_ms, member)
            redis.call("PEXPIRE", key, window_ms + 5000)
            return 0
        end

        local oldest = redis.call("ZRANGE", key, 0, 0, "WITHSCORES")
        local oldest_ms = tonumber(oldest[2])
        local wait_ms = (oldest_ms + window_ms) - now_ms
        if wait_ms < 1 then
            wait_ms = 1
        end
        return wait_ms
