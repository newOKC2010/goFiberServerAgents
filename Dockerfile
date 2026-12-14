# Build stage
FROM golang:1.25-alpine AS builder

WORKDIR /app

COPY go.mod go.sum ./
RUN go mod download

COPY . .

RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o server .

# Production stage
FROM alpine:latest

WORKDIR /app

RUN apk --no-cache add ca-certificates tzdata \
    && adduser -D -u 1000 app
ENV TZ=Asia/Bangkok

COPY --from=builder /app/server .

USER app

EXPOSE 8080

CMD ["./server"]
