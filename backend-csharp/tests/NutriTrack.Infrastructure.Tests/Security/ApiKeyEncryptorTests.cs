using NutriTrack.Infrastructure.Security;
using Xunit;

namespace NutriTrack.Infrastructure.Tests.Security;

public class ApiKeyEncryptorTests
{
    private readonly ApiKeyEncryptor _encryptor = new("a-strong-32-byte-or-longer-test-secret");

    [Fact]
    public void RoundTrips_PlaintextThroughEncryptThenDecrypt()
    {
        const string plaintext = "sk-ant-test-key-1234567890";

        var ciphertext = _encryptor.Encrypt(plaintext);

        Assert.NotEqual(plaintext, ciphertext);
        Assert.Equal(plaintext, _encryptor.Decrypt(ciphertext));
    }

    [Fact]
    public void Encrypt_ProducesDifferentCiphertextForSamePlaintextEachCall()
    {
        const string plaintext = "sk-ant-test-key-1234567890";

        var first = _encryptor.Encrypt(plaintext);
        var second = _encryptor.Encrypt(plaintext);

        Assert.NotEqual(first, second);
    }

    [Fact]
    public void Decrypt_ThrowsWhenCiphertextHasBeenTamperedWith()
    {
        var ciphertext = _encryptor.Encrypt("sk-ant-test-key-1234567890");
        var tamperedBytes = Convert.FromBase64String(ciphertext);
        tamperedBytes[^1] ^= 0xFF;
        var tampered = Convert.ToBase64String(tamperedBytes);

        Assert.ThrowsAny<Exception>(() => _encryptor.Decrypt(tampered));
    }
}
