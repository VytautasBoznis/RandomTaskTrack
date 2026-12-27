using FluentValidation;
using RandomTaskTrack.Data.Request.Settings;

namespace RandomTaskTrack.Data.Validator.Settings;

public class UpdateSettingsRequestValidator : AbstractValidator<UpdateSettingsRequest>
{
    public UpdateSettingsRequestValidator()
    {
        // It gets printed and stuck on pots, so a typo here is expensive.
        RuleFor(x => x.LabelAddress)
            .MaximumLength(200)
            .Must(BeJustAnAddress)
            .WithMessage("The address has to look like http://tasks.lan, with nothing after the name or port.")
            .When(x => !string.IsNullOrWhiteSpace(x.LabelAddress));

        RuleFor(x => x.HomeConditions).MaximumLength(1000);
        RuleFor(x => x.Country).NotEmpty().MaximumLength(100).When(x => x.Country is not null);
    }

    private static bool BeJustAnAddress(string? address) =>
        Uri.TryCreate(address!.Trim(), UriKind.Absolute, out Uri? uri)
        && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps)
        && uri.PathAndQuery == "/"
        && uri.Fragment == ""
        && uri.UserInfo == "";
}
