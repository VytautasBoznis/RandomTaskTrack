using System.Net;
using System.Net.Http.Headers;

namespace RandomTaskTrack.Business.Recipes;

/// <summary>
/// A download that survives its connection being dropped. Two gigabytes read at
/// the speed Postgres can index them holds a connection open for ten minutes or
/// more, and the host does not reliably keep it that long. A drop reopens at the
/// byte it stopped at, so the reader on top never notices.
/// </summary>
internal sealed class ResumingHttpStream : Stream
{
    /// <summary>In a row, without a single byte in between.</summary>
    private const int MaxFailures = 6;

    private readonly HttpClient _client;
    private readonly string _url;

    private HttpResponseMessage? _response;
    private Stream? _body;
    private EntityTagHeaderValue? _etag;
    private long _position;

    public ResumingHttpStream(HttpClient client, string url)
    {
        _client = client;
        _url = url;
    }

    public override async ValueTask<int> ReadAsync(Memory<byte> buffer, CancellationToken cancellationToken = default)
    {
        for (int failures = 0; ; )
        {
            try
            {
                _body ??= await OpenAsync(cancellationToken);

                int read = await _body.ReadAsync(buffer, cancellationToken);
                _position += read;

                return read;
            }
            catch (Exception ex) when (ex is IOException or HttpRequestException && ++failures < MaxFailures)
            {
                Drop();

                // 1, 2, 4, 8, 16 seconds.
                await Task.Delay(TimeSpan.FromSeconds(1 << (failures - 1)), cancellationToken);
            }
        }
    }

    private async Task<Stream> OpenAsync(CancellationToken cancellationToken)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, _url);

        if (_position > 0)
        {
            request.Headers.Range = new RangeHeaderValue(_position, null);
        }

        _response = await _client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, cancellationToken);
        _response.EnsureSuccessStatusCode();

        // Continuing from the wrong place, or in a different file, would splice
        // garbage into the middle of a recipe. Failing the run is better.
        if (_position > 0 &&
            (_response.StatusCode != HttpStatusCode.PartialContent || !Equals(_response.Headers.ETag, _etag)))
        {
            throw new InvalidOperationException("The catalog download dropped and could not be resumed");
        }

        _etag = _response.Headers.ETag;

        return await _response.Content.ReadAsStreamAsync(cancellationToken);
    }

    private void Drop()
    {
        _response?.Dispose();
        _response = null;
        _body = null;
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing)
        {
            Drop();
        }

        base.Dispose(disposing);
    }

    public override Task<int> ReadAsync(byte[] buffer, int offset, int count, CancellationToken cancellationToken) =>
        ReadAsync(buffer.AsMemory(offset, count), cancellationToken).AsTask();

    public override int Read(byte[] buffer, int offset, int count) => throw new NotSupportedException();

    public override bool CanRead => true;
    public override bool CanSeek => false;
    public override bool CanWrite => false;
    public override long Length => throw new NotSupportedException();
    public override long Position { get => _position; set => throw new NotSupportedException(); }
    public override void Flush() { }
    public override long Seek(long offset, SeekOrigin origin) => throw new NotSupportedException();
    public override void SetLength(long value) => throw new NotSupportedException();
    public override void Write(byte[] buffer, int offset, int count) => throw new NotSupportedException();
}
