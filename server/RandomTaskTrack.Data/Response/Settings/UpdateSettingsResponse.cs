using RandomTaskTrack.Data.Models.Settings;
using RandomTaskTrack.Data.Response.Base;

namespace RandomTaskTrack.Data.Response.Settings;

public class UpdateSettingsResponse : BaseResponse
{
    public AppSettings Settings { get; set; } = new();
}
