using WashGo.Application.DTOs.Bookings;
using WashGo.Application.DTOs.Pix;
using WashGo.Domain.Enums;

namespace WashGo.Application.Interfaces;

public interface IBookingService
{
    Task<AvailabilityResponse> GetAvailabilityAsync(Guid carWashId, Guid serviceId, DateOnly date);
    Task<BookingResponse> CreateAsync(Guid clientId, CreateBookingRequest request);
    Task<List<BookingResponse>> GetClientBookingsAsync(Guid clientId);
    Task<BookingResponse> CancelAsClientAsync(Guid clientId, Guid bookingId);

    Task<PixTransferResponse> GetPixTransferAsync(Guid clientId, Guid bookingId);
    Task<BookingResponse> InformPaymentAsync(Guid clientId, Guid bookingId);
    Task<BookingResponse> ConfirmPaymentAsync(Guid donoId, Guid bookingId);
    Task<BookingResponse> DenyPaymentAsync(Guid donoId, Guid bookingId);

    Task<List<BookingResponse>> GetCarWashBookingsAsync(Guid donoId, DateOnly? data = null);
    Task<BookingResponse> UpdateStatusAsync(Guid donoId, Guid bookingId, BookingStatusEnu status);
}
